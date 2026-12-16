from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from app.db.base import Base

BACKEND_ROOT = Path(__file__).resolve().parents[1]
ALEMBIC_INI = BACKEND_ROOT / "alembic.ini"


def test_alembic_config_and_single_head_revision() -> None:
    cfg = Config(str(ALEMBIC_INI))
    script = ScriptDirectory.from_config(cfg)
    heads = script.get_heads()
    assert heads == ["20261216_0001"]

    revision = script.get_revision("20261216_0001")
    assert revision is not None
    assert revision.down_revision is None


def test_sqlalchemy_metadata_contains_required_tables_and_constraints() -> None:
    expected_tables = {"profiles", "properties", "property_images", "property_amenities"}
    assert set(Base.metadata.tables.keys()) == expected_tables

    properties_table = Base.metadata.tables["properties"]
    fk_targets = {fk.column.table.name for fk in properties_table.foreign_keys}
    assert fk_targets == {"profiles"}

    property_images_table = Base.metadata.tables["property_images"]
    assert {fk.column.table.name for fk in property_images_table.foreign_keys} == {"properties"}

    property_amenities_table = Base.metadata.tables["property_amenities"]
    assert {fk.column.table.name for fk in property_amenities_table.foreign_keys} == {"properties"}
    amenity_uniques = {c.name for c in property_amenities_table.constraints if hasattr(c, "columns")}
    assert "uq_property_amenities_property_amenity" in amenity_uniques


def test_alembic_offline_upgrade_and_downgrade_sql_generation() -> None:
    stdout_up = StringIO()
    cfg_up = Config(str(ALEMBIC_INI))
    cfg_up.set_main_option(
        "sqlalchemy.url",
        "postgresql+psycopg://postgres:placeholder@localhost:5432/postgres",
    )
    with redirect_stdout(stdout_up):
        command.upgrade(cfg_up, "head", sql=True)
    upgrade_sql = stdout_up.getvalue()

    for expected_snippet in (
        "CREATE TABLE public.profiles",
        "CREATE TABLE private.user_roles",
        "CREATE TABLE public.properties",
        "CREATE TABLE public.property_images",
        "CREATE TABLE public.property_amenities",
        "ENABLE ROW LEVEL SECURITY",
        "CREATE POLICY properties_select_public_or_owner",
        "CREATE OR REPLACE FUNCTION public.handle_new_auth_user()",
        "ix_properties_public_discovery",
    ):
        assert expected_snippet in upgrade_sql

    stdout_down = StringIO()
    cfg_down = Config(str(ALEMBIC_INI))
    cfg_down.set_main_option(
        "sqlalchemy.url",
        "postgresql+psycopg://postgres:placeholder@localhost:5432/postgres",
    )
    with redirect_stdout(stdout_down):
        command.downgrade(cfg_down, "20261216_0001:base", sql=True)
    downgrade_sql = stdout_down.getvalue()
    assert "DROP TABLE public.properties" in downgrade_sql
    assert "DROP TABLE private.user_roles" in downgrade_sql
