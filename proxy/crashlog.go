// The crash line the client writes when the TypeScript runner dies before it can write its own (KWB-388): its static import is
// missing, its file is gone, node itself fails. node then exits 1 with its message on stderr and says nothing on stdout, and the
// runner's own crash logging (lib/event-log.mts logCall, which writes .claude/logs/crashes.jsonl) never ran. A runner that ran
// answers with exit 0 or 2 (a refusal is 2), so any other code with no verdict on stdout is a crash the client records.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	crashFile   = "crashes.jsonl" // under .claude/logs, as lib/event-log.mts CRASHES
	crashRunner = "run-hooks"     // the hook name of a line the runner itself could not write
	crashLines  = 8               // the first non-blank lines of stderr kept (node's own message comes after its source excerpt)
	crashKeep   = 600             // and at most this many bytes of them
)

// capture passes every write on and keeps the first bytes of it.
type capture struct {
	to  io.Writer
	buf bytes.Buffer
}

func (c *capture) Write(b []byte) (int, error) {
	if room := 64*1024 - c.buf.Len(); room > 0 {
		c.buf.Write(b[:min(len(b), room)])
	}
	return c.to.Write(b)
}

// isCrash: the runner exited with a code that is neither an answer (0) nor a refusal (2), and said no verdict on stdout.
func isCrash(code int, stdout string) bool {
	return code != 0 && code != 2 && strings.TrimSpace(stdout) == ""
}

// reasonOf: the first lines of stderr, cut.
func reasonOf(stderr string) string {
	kept := []string{}
	for _, l := range strings.Split(stderr, "\n") {
		if strings.TrimSpace(l) != "" && len(kept) < crashLines {
			kept = append(kept, strings.TrimRight(l, " \t\r"))
		}
	}
	reason := strings.Join(kept, "\n")
	if len(reason) > crashKeep {
		reason = reason[:crashKeep]
	}
	if reason == "" {
		return "no message"
	}
	return reason
}

// logCrash appends one line to the project's .claude/logs/crashes.jsonl, in one O_APPEND write. A project with no .claude gets none.
func (j *job) logCrash(code int, stderr string) {
	dir := filepath.Join(j.project, ".claude")
	if st, err := os.Stat(dir); err != nil || !st.IsDir() {
		return
	}
	var ev struct {
		Session string `json:"session_id"`
		Event   string `json:"hook_event_name"`
		Tool    string `json:"tool_name"`
	}
	json.Unmarshal(j.stdin, &ev) // an event that does not parse is still a crash: its fields stay empty
	t := time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
	reason := reasonOf(stderr)
	sum := sha256.Sum256([]byte(t + crashRunner + reason))
	line, _ := json.Marshal(map[string]any{ // Marshal of strings and a number cannot fail
		"id": hex.EncodeToString(sum[:])[:8], "t": t, "hook": crashRunner, "code": code, "reason": reason,
		"session": ev.Session, "cwd": j.cwd, "event": ev.Event, "tool": ev.Tool, "source": "proxy",
	})
	logs := filepath.Join(dir, "logs")
	if os.MkdirAll(logs, 0o755) != nil {
		return
	}
	f, err := os.OpenFile(filepath.Join(logs, crashFile), os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644)
	if err != nil {
		return
	}
	f.Write(append(line, '\n'))
	f.Close()
}
