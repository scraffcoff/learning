# Go клиент

Read-only пример на стандартной библиотеке. Переменные окружения ONEC_URL (полный HTTPS URL опубликованного OData EntitySet), ONEC_USER, ONEC_PASSWORD. Сначала проверь метаданные. Не отключай TLS.
```go
package main
import (
 "context"
 "fmt"
 "io"
 "net/http"
 "net/url"
 "os"
 "time"
)
func main() {
 if err := run(); err != nil { fmt.Fprintln(os.Stderr, err); os.Exit(1) }
}
func run() error {
 u, err := url.Parse(os.Getenv("ONEC_URL"))
 if err != nil || u.Scheme != "https" || u.Host == "" { return fmt.Errorf("invalid HTTPS URL") }
 q := u.Query(); q.Set("$top", "10"); q.Set("$format", "json"); u.RawQuery = q.Encode()
 ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second); defer cancel()
 req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
 if err != nil { return err }
 req.SetBasicAuth(os.Getenv("ONEC_USER"), os.Getenv("ONEC_PASSWORD"))
 client := &http.Client{Timeout: 15*time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
 resp, err := client.Do(req); if err != nil { return err }; defer resp.Body.Close()
 if resp.StatusCode != 200 { return fmt.Errorf("HTTP %d", resp.StatusCode) }
 // Only print approved synthetic training data.
 _, err = io.Copy(os.Stdout, io.LimitReader(resp.Body, 1<<20)); return err
}
```
Для production добавь проверку размера и JSON-схемы, пагинацию, безопасное логирование, allowlist хостов, retry с backoff только для безопасных операций. Пример не подключался к реальной базе.

[[1С|К содержанию темы]]
