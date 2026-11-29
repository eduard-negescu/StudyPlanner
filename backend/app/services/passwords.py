from app.core.security import hash_password

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128


def validate_password_length(password: str) -> None:
    if not MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH:
        raise ValueError(
            f"Parola trebuie să aibă între {MIN_PASSWORD_LENGTH} și {MAX_PASSWORD_LENGTH} caractere."
        )


def hash_new_password(password: str) -> str:
    validate_password_length(password)
    return hash_password(password)
