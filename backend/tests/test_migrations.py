"""Alembic göçü + seed, gerçek bir dosya veritabanında uçtan uca çalışır."""
from alembic import command
from sqlalchemy import inspect
from sqlalchemy.orm import sessionmaker

from app.cli import _alembic_cfg
from app.db.session import make_engine
from app.seed.seed import seed


def test_alembic_upgrade_and_seed(tmp_path, monkeypatch):
    url = f"sqlite:///{(tmp_path / 't.db').as_posix()}"
    monkeypatch.setenv("DONGU_DATABASE_URL", url)
    command.upgrade(_alembic_cfg(), "head")
    engine = make_engine(url)
    assert {"materials", "transformations", "organizations", "supplies", "demands", "sources"} <= set(inspect(engine).get_table_names())
    with sessionmaker(bind=engine)() as s:
        counts = seed(s, reset=True)
        again = seed(s, reset=True)  # yeniden seed idempotent
    assert counts == again and counts["organizations"] >= 20
    engine.dispose()
