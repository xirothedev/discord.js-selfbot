// Experimental native Go route handler for Next.js 16.5 (experimental.goRoutes).
// Every method Next.js dispatches is implemented here: GET, POST, PUT, PATCH,
// DELETE, HEAD, and OPTIONS. Helpers live in this file; only top-level
// method functions are registered as handlers.
package route

import (
	"encoding/json"
	"io"
	"net/http"
	"runtime"
	"strings"
	"time"
)

const maxBody = 1 << 20

type payload struct {
	Method string              `json:"method"`
	Path   string              `json:"path"`
	Query  map[string][]string `json:"query"`
	Header map[string]string   `json:"header"`
	Body   string              `json:"body,omitempty"`
	Go     string              `json:"go"`
	Now    string              `json:"now"`
}

func describe(r *http.Request) payload {
	header := map[string]string{}
	for _, name := range []string{"Accept", "Content-Type", "User-Agent", "X-Request-Id"} {
		if value := r.Header.Get(name); value != "" {
			header[name] = value
		}
	}
	return payload{
		Method: r.Method,
		Path:   r.URL.Path,
		Query:  r.URL.Query(),
		Header: header,
		Go:     runtime.Version(),
		Now:    time.Now().UTC().Format(time.RFC3339),
	}
}

func write(w http.ResponseWriter, value payload) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	if err := json.NewEncoder(w).Encode(value); err != nil {
		http.Error(w, "Failed to encode response", http.StatusInternalServerError)
	}
}

func echoBody(w http.ResponseWriter, r *http.Request) {
	item := describe(r)
	r.Body = http.MaxBytesReader(w, r.Body, maxBody)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Request body exceeds 1 MiB", http.StatusRequestEntityTooLarge)
		return
	}
	item.Body = string(body)
	write(w, item)
}

func GET(w http.ResponseWriter, r *http.Request) {
	write(w, describe(r))
}

func POST(w http.ResponseWriter, r *http.Request) {
	echoBody(w, r)
}

func PUT(w http.ResponseWriter, r *http.Request) {
	echoBody(w, r)
}

func PATCH(w http.ResponseWriter, r *http.Request) {
	echoBody(w, r)
}

func DELETE(w http.ResponseWriter, r *http.Request) {
	write(w, describe(r))
}

func HEAD(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("X-Go-Version", runtime.Version())
	w.WriteHeader(http.StatusOK)
}

func OPTIONS(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Allow", strings.Join([]string{"DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"}, ", "))
	w.WriteHeader(http.StatusNoContent)
}
