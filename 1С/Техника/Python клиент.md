# Python клиент

```python
import os
import requests
from urllib.parse import urlparse
url = os.environ["ONEC_URL"]
assert urlparse(url).scheme == "https"
r = requests.get(url, params={"$top": 10, "$format": "json"},
                 auth=(os.environ["ONEC_USER"], os.environ["ONEC_PASSWORD"]),
                 timeout=(5, 15), allow_redirects=False)
if r.status_code != 200:
    raise RuntimeError(f"HTTP {r.status_code}")
# Only for synthetic training data.
for row in r.json().get("value", []):
    print(row.get("Description"))
```
Установи requests в виртуальное окружение. Проверь структуру ответа и имя поля по метаданным. Production требует лимитов размера, проверки хоста, схемы ответа и безопасного хранения секретов. Пример не подключался к реальной базе.

[[1С|К содержанию темы]]
