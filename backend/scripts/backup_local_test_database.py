import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.session import engine


def main() -> None:
    parser = argparse.ArgumentParser(description="Back up the designated local SupportHub test DB.")
    parser.add_argument("path")
    args = parser.parse_args()
    target = Path(args.path).resolve()
    allowed_root = Path(r"D:\SupportHub\DB").resolve()
    if allowed_root not in target.parents or target.suffix.casefold() != ".bak":
        raise SystemExit("Backup target must be a .bak file below D:\\SupportHub\\DB.")
    if target.exists():
        raise SystemExit("The backup file already exists.")
    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise SystemExit("Expected the local MillensysSupportHub database.")
    escaped = str(target).replace("'", "''")
    connection = engine.raw_connection()
    try:
        driver = connection.driver_connection
        if callable(driver.autocommit):
            driver.autocommit(True)
        else:
            driver.autocommit = True
        cursor = connection.driver_connection.cursor()
        try:
            cursor.execute(
                f"BACKUP DATABASE [MillensysSupportHub] TO DISK = N'{escaped}' "
                "WITH COPY_ONLY, CHECKSUM, INIT"
            )
            while cursor.nextset():
                pass
        finally:
            cursor.close()
        cursor = connection.driver_connection.cursor()
        try:
            cursor.execute(f"RESTORE VERIFYONLY FROM DISK = N'{escaped}' WITH CHECKSUM")
            while cursor.nextset():
                pass
        finally:
            cursor.close()
    finally:
        connection.close()
    if target.stat().st_size <= 0:
        raise SystemExit("The verified backup file is empty.")
    print(target)


if __name__ == "__main__":
    main()
