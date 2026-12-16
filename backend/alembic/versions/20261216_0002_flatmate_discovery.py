"""Add public.user_preferences table, flatmate discovery indexes, and RLS policies.

Revision ID: 20261216_0002
Revises: 20261216_0001
Create Date: 2026-12-16 04:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "20261216_0002"
down_revision: Union[str, Sequence[str], None] = "20261216_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_preferences",
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("min_budget", sa.Integer(), nullable=True),
        sa.Column("max_budget", sa.Integer(), nullable=True),
        sa.Column("accommodation_type", sa.Text(), nullable=True),
        sa.Column("furnishing_preference", sa.Text(), nullable=True),
        sa.Column("move_in_date", sa.Date(), nullable=True),
        sa.Column("cleanliness_level", sa.Integer(), nullable=True),
        sa.Column("sleep_schedule", sa.Text(), nullable=True),
        sa.Column("work_schedule", sa.Text(), nullable=True),
        sa.Column("smoking_preference", sa.Text(), nullable=True),
        sa.Column("drinking_preference", sa.Text(), nullable=True),
        sa.Column("pet_preference", sa.Text(), nullable=True),
        sa.Column("guest_preference", sa.Text(), nullable=True),
        sa.Column("food_preference", sa.Text(), nullable=True),
        sa.Column("social_habits", sa.Text(), nullable=True),
        sa.Column(
            "non_negotiables",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "additional_preferences",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "is_flatmate_discoverable",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "is_adult",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column("age_range", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "min_budget IS NULL OR min_budget >= 0",
            name="ck_user_preferences_min_budget",
        ),
        sa.CheckConstraint(
            "max_budget IS NULL OR max_budget >= 0",
            name="ck_user_preferences_max_budget",
        ),
        sa.CheckConstraint(
            "min_budget IS NULL OR max_budget IS NULL OR min_budget <= max_budget",
            name="ck_user_preferences_budget_order",
        ),
        sa.CheckConstraint(
            "cleanliness_level IS NULL OR (cleanliness_level >= 1 AND cleanliness_level <= 5)",
            name="ck_user_preferences_cleanliness_level",
        ),
        sa.CheckConstraint(
            "sleep_schedule IS NULL OR sleep_schedule IN ('early_bird', 'flexible', 'night_owl')",
            name="ck_user_preferences_sleep_schedule",
        ),
        sa.CheckConstraint(
            "work_schedule IS NULL OR work_schedule IN ('remote', 'hybrid', 'on_site', 'student')",
            name="ck_user_preferences_work_schedule",
        ),
        sa.CheckConstraint(
            "smoking_preference IS NULL OR smoking_preference IN ('no_smoking', 'outside_only', 'smoking_ok')",
            name="ck_user_preferences_smoking_preference",
        ),
        sa.CheckConstraint(
            "drinking_preference IS NULL OR drinking_preference IN ('no_drinking', 'occasionally', 'socially')",
            name="ck_user_preferences_drinking_preference",
        ),
        sa.CheckConstraint(
            "pet_preference IS NULL OR pet_preference IN ('no_pets', 'pet_friendly', 'has_pets')",
            name="ck_user_preferences_pet_preference",
        ),
        sa.CheckConstraint(
            "guest_preference IS NULL OR guest_preference IN ('rarely', 'occasionally', 'weekends')",
            name="ck_user_preferences_guest_preference",
        ),
        sa.CheckConstraint(
            "age_range IS NULL OR age_range IN ('18-21', '22-25', '26-30', '31-35', '36+')",
            name="ck_user_preferences_age_range",
        ),
        sa.CheckConstraint(
            "NOT is_flatmate_discoverable OR is_adult",
            name="ck_user_preferences_discoverable_requires_adult",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["public.profiles.id"],
            name="user_preferences_user_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", name="user_preferences_pkey"),
        schema="public",
    )

    op.create_index(
        "ix_user_preferences_discovery",
        "user_preferences",
        ["is_flatmate_discoverable", "is_adult", "work_schedule", "sleep_schedule", "max_budget"],
        unique=False,
        schema="public",
    )
    op.create_index(
        "ix_user_preferences_updated_at",
        "user_preferences",
        ["updated_at"],
        unique=False,
        schema="public",
    )
    op.create_index(
        "ix_profiles_discovery_visibility",
        "profiles",
        ["account_status", "profile_visibility"],
        unique=False,
        schema="public",
    )
    op.execute("CREATE INDEX ix_profiles_lower_city ON public.profiles (lower(city))")

    # Reuse public.set_updated_at() created in 20261216_0001
    op.execute(
        """
        CREATE TRIGGER trg_user_preferences_set_updated_at
            BEFORE UPDATE ON public.user_preferences
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();
        """
    )

    op.execute("ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;")

    # Supabase role grants & RLS policies for public.user_preferences
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
               AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated')
               AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role')
               AND EXISTS (
                   SELECT 1
                   FROM pg_proc p
                   JOIN pg_namespace n ON n.oid = p.pronamespace
                   WHERE n.nspname = 'auth' AND p.proname = 'uid'
               ) THEN
                REVOKE ALL ON TABLE public.user_preferences FROM PUBLIC;
                GRANT SELECT ON public.user_preferences TO anon, authenticated;
                GRANT INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;
                GRANT ALL ON TABLE public.user_preferences TO service_role;

                DROP POLICY IF EXISTS user_preferences_select_discoverable_or_own ON public.user_preferences;
                CREATE POLICY user_preferences_select_discoverable_or_own ON public.user_preferences
                    FOR SELECT
                    USING (
                        (
                            is_flatmate_discoverable = true
                            AND is_adult = true
                            AND EXISTS (
                                SELECT 1
                                FROM public.profiles p
                                WHERE p.id = user_id
                                  AND p.account_status = 'active'
                                  AND p.profile_visibility = 'public'
                            )
                        )
                        OR auth.uid() = user_id
                        OR private.is_admin()
                    );

                DROP POLICY IF EXISTS user_preferences_insert_own ON public.user_preferences;
                CREATE POLICY user_preferences_insert_own ON public.user_preferences
                    FOR INSERT
                    WITH CHECK (auth.uid() = user_id);

                DROP POLICY IF EXISTS user_preferences_update_own_or_admin ON public.user_preferences;
                CREATE POLICY user_preferences_update_own_or_admin ON public.user_preferences
                    FOR UPDATE
                    USING (auth.uid() = user_id OR private.is_admin())
                    WITH CHECK (auth.uid() = user_id OR private.is_admin());

                DROP POLICY IF EXISTS user_preferences_delete_own_or_admin ON public.user_preferences;
                CREATE POLICY user_preferences_delete_own_or_admin ON public.user_preferences
                    FOR DELETE
                    USING (auth.uid() = user_id OR private.is_admin());
            END IF;
        END $$;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = 'user_preferences'
            ) THEN
                DROP POLICY IF EXISTS user_preferences_delete_own_or_admin ON public.user_preferences;
                DROP POLICY IF EXISTS user_preferences_update_own_or_admin ON public.user_preferences;
                DROP POLICY IF EXISTS user_preferences_insert_own ON public.user_preferences;
                DROP POLICY IF EXISTS user_preferences_select_discoverable_or_own ON public.user_preferences;
            END IF;
        END $$;
        """
    )
    op.execute("DROP TRIGGER IF EXISTS trg_user_preferences_set_updated_at ON public.user_preferences;")
    op.execute("DROP INDEX IF EXISTS public.ix_profiles_lower_city;")
    op.drop_index("ix_profiles_discovery_visibility", table_name="profiles", schema="public")
    op.drop_index("ix_user_preferences_updated_at", table_name="user_preferences", schema="public")
    op.drop_index("ix_user_preferences_discovery", table_name="user_preferences", schema="public")
    op.drop_table("user_preferences", schema="public")
