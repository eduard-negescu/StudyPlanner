import argparse
import asyncio
import getpass
import sys

from sqlalchemy import select, update

from app.core.security import utcnow
from app.db.session import SessionLocal, engine
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.services.passwords import hash_new_password


async def reset_user_password(email: str, new_password: str) -> bool:
    normalized = email.strip().lower()
    password_hash = hash_new_password(new_password)
    async with SessionLocal() as session:
        user = await session.scalar(select(User).where(User.email == normalized))
        if user is None:
            return False
        user.password_hash = password_hash
        await session.execute(
            update(RefreshToken)
            .where(
                RefreshToken.user_id == user.id,
                RefreshToken.revoked_at.is_(None),
            )
            .values(revoked_at=utcnow())
        )
        await session.commit()
    return True


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Reset a StudyPlanner user's password.")
    parser.add_argument("email")
    parser.add_argument("--password", help="New password (prompted securely when omitted).")
    return parser.parse_args(argv)


def _read_password(args: argparse.Namespace) -> str:
    if args.password:
        return args.password
    first = getpass.getpass("New password: ")
    second = getpass.getpass("Confirm new password: ")
    if first != second:
        raise ValueError("Passwords do not match.")
    return first


async def _run(args: argparse.Namespace) -> int:
    try:
        password = _read_password(args)
        updated = await reset_user_password(args.email, password)
    except ValueError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 2
    finally:
        await engine.dispose()
    if not updated:
        print(f"No user found with email {args.email}.", file=sys.stderr)
        return 1
    print(f"Password updated and refresh tokens revoked for {args.email}.")
    return 0


def main(argv: list[str] | None = None) -> None:
    sys.exit(asyncio.run(_run(_parse_args(argv))))


if __name__ == "__main__":
    main()
