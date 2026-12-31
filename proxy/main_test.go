package main

import (
	"bytes"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"syscall"
	"testing"
	"time"
)

func needNode(t *testing.T) {
	t.Helper()
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("node is not on PATH")
	}
}

// The selftest is the client's proof: every plant is caught (hook-proxy --selftest runs the same cases).
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestSelftest(t *testing.T) {
	needNode(t)
	var out bytes.Buffer
	if code := selftest(&out); code != 0 {
		t.Fatalf("selftest exit %d:\n%s", code, out.String())
	}
}

// The key and the folder are the TypeScript owner's (proxy-wire.mts daemonKey): the vectors were made by it.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestKeyIsTheTypeScriptKey(t *testing.T) {
	if got := daemonKey(501, "/work/p", "{\"a\":1}\n", "/usr/local/bin/node"); got != "d77e272e6e58fdfc" {
		t.Errorf("key %s", got)
	}
	if got := daemonKey(0, "/work/ünï", "", "/n"); got != "111a3723b5fa4e36" {
		t.Errorf("key %s", got)
	}
}

// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestCacheFolderOrder(t *testing.T) {
	env := func(m map[string]string) func(string) string { return func(k string) string { return m[k] } }
	cases := []struct {
		env  map[string]string
		goos string
		want string
	}{
		{map[string]string{"CLAUDE_PACKS_CACHE": "/c", "XDG_RUNTIME_DIR": "/x"}, "darwin", "/c"},
		{map[string]string{"XDG_RUNTIME_DIR": "/x"}, "linux", "/x/claude-packs"},
		{nil, "darwin", "/h/Library/Caches/claude-packs"},
		{nil, "linux", "/h/.cache/claude-packs"},
	}
	for _, c := range cases {
		if got := cacheFolder(env(c.env), "/h", c.goos); got != c.want {
			t.Errorf("%v %s: %s, want %s", c.env, c.goos, got, c.want)
		}
	}
}

// A socket path over 100 bytes (macOS allows 104) moves every file to /tmp/claude-packs-<uid>; a 90-character HOME does too.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestSocketPathStaysUnderTheLimit(t *testing.T) {
	home := "/Users/" + strings.Repeat("h", 82)
	f := daemonFiles(cacheFolder(func(string) string { return "" }, home, "darwin"), "0123456789abcdef", 501)
	if f.folder != "/tmp/claude-packs-501" || len(f.socket) >= 104 || filepath.Dir(f.lock) != f.folder {
		t.Errorf("%+v", f)
	}
	short := daemonFiles("/c", "0123456789abcdef", 501)
	if short.socket != "/c/0123456789abcdef.sock" {
		t.Errorf("%+v", short)
	}
}

// No prefix of a reply record is a reply: a cut reply is never read as exit 0.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestEveryPrefixOfAReplyIsNotAReply(t *testing.T) {
	whole := record([]byte(`{"code":2,"stdout":"o","stderr":"e"}`))
	if r, err := readReply(bytes.NewReader(whole)); err != nil || r.Code != 2 || r.Stdout != "o" || r.Stderr != "e" || r.Fallback {
		t.Fatalf("whole: %+v %v", r, err)
	}
	for n := 0; n < len(whole); n++ {
		if r, err := readReply(bytes.NewReader(whole[:n])); err == nil {
			t.Fatalf("a prefix of %d bytes was read as %+v", n, r)
		}
	}
	for _, bad := range []string{`{}`, `{"code":1}`, `{"code":"2","stdout":"","stderr":""}`, `nope`} {
		if _, err := readReply(bytes.NewReader(record([]byte(bad)))); err == nil {
			t.Errorf("%s was read as a reply", bad)
		}
	}
}

// A request over 64 MB is the TypeScript runner's and no connection is made.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestAHugeRequestIsJudgedByTypeScript(t *testing.T) {
	needNode(t)
	r, err := newRig("")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(r.dir)
	f, err := serve(r.socket(), answers(0, "", ""))
	if err != nil {
		t.Fatal(err)
	}
	defer f.listener.Close()
	r.p.stdin = make([]byte, maxStdin+1)
	if code := r.run(); code != 2 || !strings.Contains(r.err.String(), judgedMark) || f.conns.Load() != 0 {
		t.Errorf("exit %d, stderr %q, connections %d", code, r.err.String(), f.conns.Load())
	}
}

// The client's own line in hooks.log: the event's name and tool, its wall, hook proxy and source proxy.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestTheProxyLine(t *testing.T) {
	needNode(t)
	r, err := newRig("")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(r.dir)
	f, _ := serve(r.socket(), answers(0, "", ""))
	defer f.listener.Close()
	r.run()
	log, _ := os.ReadFile(filepath.Join(r.project, ".claude", "hooks.log"))
	line := regexp.MustCompile(`^\d{4}-\d\d-\d\dT[\d:.]+Z\tPreToolUse\tproxy\t\d+\t0\tBash\t0\tproxy\n$`)
	if !line.Match(log) {
		t.Errorf("hooks.log: %q", log)
	}
}

// W10b review finding 15: when Claude kills the client, the TypeScript runner it started and that runner's children go with it.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestTheClientsDeathReachesItsChild(t *testing.T) {
	r, err := newRig("")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(r.dir)
	pidFile := filepath.Join(r.dir, "grandchild.pid")
	script := "sleep 60 &\necho $! > " + pidFile + "\nwait\n"
	if err := os.WriteFile(filepath.Join(r.project, ".claude", "hooks", "run-hooks.mjs"), []byte(script), 0o700); err != nil {
		t.Fatal(err)
	}
	j := &job{proc: r.p, project: r.project, node: "/bin/sh"}
	done := make(chan int, 1)
	go func() { done <- j.runTypeScript() }()
	var pid int
	for i := 0; i < 200 && pid == 0; i++ {
		time.Sleep(25 * time.Millisecond)
		if b, err := os.ReadFile(pidFile); err == nil {
			pid, _ = strconv.Atoi(strings.TrimSpace(string(b)))
		}
	}
	if pid == 0 {
		t.Fatal("the runner stub never started its child")
	}
	defer syscall.Kill(pid, syscall.SIGKILL)
	syscall.Kill(os.Getpid(), syscall.SIGTERM) // Claude's timeout: the client is told to end
	select {
	case code := <-done:
		if code == 0 {
			t.Errorf("a client that was killed exited %d: never 0 unjudged", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("runTypeScript did not return after the signal")
	}
	for i := 0; i < 40; i++ {
		if syscall.Kill(pid, 0) != nil {
			return
		}
		time.Sleep(25 * time.Millisecond)
	}
	t.Errorf("the runner's child %d is still alive after the client was told to end", pid)
}

func runnerWith(t *testing.T, r *rig, text string) {
	t.Helper()
	if err := os.WriteFile(filepath.Join(r.project, ".claude", "hooks", "run-hooks.mjs"), []byte(text), 0o600); err != nil {
		t.Fatal(err)
	}
	r.p.env = append(r.p.env, "CLAUDE_PACKS_DAEMON=off")
}

// KWB-388: a runner whose static import is missing exits 1 from node before its own code runs; the client logs that as a crash.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestARunnerThatCannotLoadIsLoggedAsACrash(t *testing.T) {
	needNode(t)
	r, err := newRig("")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(r.dir)
	runnerWith(t, r, "import { gone } from './lib/not-installed.mjs';\ngone();\n")
	if code := r.run(); code != 1 {
		t.Fatalf("exit %d, want node's 1", code)
	}
	b, _ := os.ReadFile(filepath.Join(r.project, ".claude", "logs", "crashes.jsonl"))
	var row struct {
		Hook, Reason, Event, Tool, T string
		Code                         int
	}
	if err := json.Unmarshal(b, &row); err != nil {
		t.Fatalf("crashes.jsonl %q: %v", b, err)
	}
	if row.Hook != "run-hooks" || row.Code != 1 || !strings.Contains(row.Reason, "not-installed.mjs") || row.Event != "PreToolUse" || row.Tool != "Bash" || row.T == "" {
		t.Errorf("crash line %+v", row)
	}
}

// A hook's real refusal (exit 2) and a clean pass are no crash, and neither is a nonzero exit that answered on stdout.
// in turn: these tests start node runners and a resident judge that collide when run together (KWB-689)
func TestARefusalIsNotLoggedAsACrash(t *testing.T) {
	needNode(t)
	for name, text := range map[string]string{
		"refusal": "process.stderr.write('refused\\n');process.exit(2);\n",
		"pass":    "process.exit(0);\n",
		"verdict": "process.stdout.write('{\"systemMessage\":\"x\"}');process.exit(1);\n",
	} {
		r, err := newRig("")
		if err != nil {
			t.Fatal(err)
		}
		runnerWith(t, r, text)
		r.run()
		if b, err := os.ReadFile(filepath.Join(r.project, ".claude", "logs", "crashes.jsonl")); err == nil {
			t.Errorf("%s was logged as a crash: %s", name, b)
		}
		os.RemoveAll(r.dir)
	}
}
