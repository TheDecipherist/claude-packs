// waits-go-source: the Go program the Go reader of waits builds (lib/waits-go.mts), parsed by Go's own go/parser and go/ast.
// It reads a JSON list of sources on stdin and prints one list of {kind, line} per source.
//   loop: a `range` or three-clause `for` whose body makes a blocking call: os/exec's Run, Output, CombinedOutput, Wait;
//         net/http's Get, Post, Head, PostForm, and a client's Do. Not a candidate: a loop with only a condition (a poll),
//         a body that already starts goroutines, leaves early (break, return), sleeps, or carries a value from one item to
//         the next (an op-assignment, or a name it assigns with `=` that a blocking call reads).
//   row:  two assignments in a row, each of a blocking call, where the second reads no name the first binds (err and _
//         left out).
//   test: a `func TestX(t *testing.T)` that never calls t.Parallel(), unless it calls t.Setenv or t.Chdir (Go refuses
//         those beside Parallel).
// Each line is indented two spaces, so none reads as code of this module; the replace below takes them off.
const GO_WAITS_INDENTED = String.raw `  package main

  import (
  	"encoding/json"
  	"go/ast"
  	"go/parser"
  	"go/token"
  	"os"
  	"strings"
  )

  type found = map[string]any

  var execCalls = map[string]bool{"Run": true, "Output": true, "CombinedOutput": true, "Wait": true}
  var httpCalls = map[string]bool{"Get": true, "Post": true, "Head": true, "PostForm": true}

  func identOf(e ast.Expr) string {
  	if id, ok := e.(*ast.Ident); ok {
  		return id.Name
  	}
  	return ""
  }

  func reader(f *ast.File) func(*ast.CallExpr) bool {
  	exec, http := false, false
  	for _, imp := range f.Imports {
  		exec = exec || imp.Path.Value == "\"os/exec\""
  		http = http || imp.Path.Value == "\"net/http\""
  	}
  	return func(c *ast.CallExpr) bool {
  		sel, ok := c.Fun.(*ast.SelectorExpr)
  		if !ok {
  			return false
  		}
  		name, recv := sel.Sel.Name, identOf(sel.X)
  		if exec && execCalls[name] {
  			return true
  		}
  		return http && (recv == "http" && httpCalls[name] || name == "Do" && strings.Contains(strings.ToLower(recv), "client"))
  	}
  }

  // own walks a node, never into a function literal or a go statement (work already started apart).
  func own(n ast.Node, visit func(ast.Node)) {
  	ast.Inspect(n, func(c ast.Node) bool {
  		switch c.(type) {
  		case *ast.FuncLit:
  			return false
  		case *ast.GoStmt:
  			visit(c)
  			return false
  		}
  		if c != nil {
  			visit(c)
  		}
  		return true
  	})
  }

  func names(n ast.Node) map[string]bool {
  	out := map[string]bool{}
  	own(n, func(c ast.Node) {
  		if id, ok := c.(*ast.Ident); ok {
  			out[id.Name] = true
  		}
  	})
  	return out
  }

  func loopWaits(body *ast.BlockStmt, isWait func(*ast.CallExpr) bool) bool {
  	var calls []ast.Node
  	leaves, carried := false, false
  	assigned := map[string]bool{}
  	own(body, func(c ast.Node) {
  		switch s := c.(type) {
  		case *ast.CallExpr:
  			if isWait(s) {
  				calls = append(calls, s)
  			}
  			if sel, ok := s.Fun.(*ast.SelectorExpr); ok && identOf(sel.X) == "time" && sel.Sel.Name == "Sleep" {
  				leaves = true
  			}
  		case *ast.GoStmt, *ast.ReturnStmt:
  			leaves = true
  		case *ast.BranchStmt:
  			leaves = leaves || s.Tok == token.BREAK
  		case *ast.AssignStmt:
  			carried = carried || s.Tok != token.ASSIGN && s.Tok != token.DEFINE
  			for _, l := range s.Lhs {
  				if s.Tok == token.ASSIGN && identOf(l) != "" && identOf(l) != "err" {
  					assigned[identOf(l)] = true
  				}
  			}
  		case *ast.IncDecStmt:
  			carried = true
  		}
  	})
  	for _, c := range calls {
  		for n := range names(c) {
  			carried = carried || assigned[n]
  		}
  	}
  	return len(calls) > 0 && !leaves && !carried
  }

  func waitAssign(s ast.Stmt, isWait func(*ast.CallExpr) bool) *ast.AssignStmt {
  	a, ok := s.(*ast.AssignStmt)
  	if !ok || len(a.Rhs) != 1 {
  		return nil
  	}
  	if c, ok := a.Rhs[0].(*ast.CallExpr); ok && isWait(c) {
  		return a
  	}
  	return nil
  }

  func testWaits(fn *ast.FuncDecl) bool {
  	if !strings.HasPrefix(fn.Name.Name, "Test") || fn.Body == nil || fn.Type.Params == nil || len(fn.Type.Params.List) != 1 {
  		return false
  	}
  	if star, ok := fn.Type.Params.List[0].Type.(*ast.StarExpr); !ok || !strings.HasSuffix(types(star.X), "testing.T") {
  		return false
  	}
  	alone := true
  	own(fn.Body, func(c ast.Node) {
  		if call, ok := c.(*ast.CallExpr); ok {
  			if sel, ok := call.Fun.(*ast.SelectorExpr); ok && (sel.Sel.Name == "Parallel" || sel.Sel.Name == "Setenv" || sel.Sel.Name == "Chdir") {
  				alone = false
  			}
  		}
  	})
  	return alone
  }

  func types(e ast.Expr) string {
  	if sel, ok := e.(*ast.SelectorExpr); ok {
  		return identOf(sel.X) + "." + sel.Sel.Name
  	}
  	return identOf(e)
  }

  func waits(src string) []found {
  	fs := token.NewFileSet()
  	f, err := parser.ParseFile(fs, "x.go", src, 0)
  	out := []found{}
  	if err != nil {
  		return out
  	}
  	isWait := reader(f)
  	line := func(n ast.Node) int { return fs.Position(n.Pos()).Line }
  	ast.Inspect(f, func(n ast.Node) bool {
  		switch s := n.(type) {
  		case *ast.RangeStmt:
  			if loopWaits(s.Body, isWait) {
  				out = append(out, found{"kind": "loop", "line": line(s)})
  			}
  		case *ast.ForStmt:
  			if s.Init != nil && s.Cond != nil && s.Post != nil && loopWaits(s.Body, isWait) {
  				out = append(out, found{"kind": "loop", "line": line(s)})
  			}
  		case *ast.BlockStmt:
  			for i := 1; i < len(s.List); i++ {
  				a, b := waitAssign(s.List[i-1], isWait), waitAssign(s.List[i], isWait)
  				if a == nil || b == nil {
  					continue
  				}
  				reads, dependent := names(b.Rhs[0]), false
  				for _, l := range a.Lhs {
  					if n := identOf(l); n != "_" && n != "err" && reads[n] {
  						dependent = true
  					}
  				}
  				if !dependent {
  					out = append(out, found{"kind": "row", "line": line(b)})
  				}
  			}
  		case *ast.FuncDecl:
  			if testWaits(s) {
  				out = append(out, found{"kind": "test", "line": line(s)})
  			}
  		}
  		return true
  	})
  	return out
  }

  func main() {
  	var sources []string
  	if err := json.NewDecoder(os.Stdin).Decode(&sources); err != nil {
  		os.Exit(2)
  	}
  	all := [][]found{}
  	for _, s := range sources {
  		all = append(all, waits(s))
  	}
  	json.NewEncoder(os.Stdout).Encode(all)
  }
  `;
export const GO_WAITS = GO_WAITS_INDENTED.replace(/^  /gm, '');
