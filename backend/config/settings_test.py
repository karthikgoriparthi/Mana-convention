from config.settings import *  # noqa

# Test settings using in-memory SQLite so unit/API tests can run cleanly
# without modifying or depending on external MySQL server permissions.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}
