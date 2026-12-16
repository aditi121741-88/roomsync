"""Create initial RoomSync tables, indexes, constraints, triggers, and Supabase RLS policies.

Revision ID: 20261216_0001
Revises:
Create Date: 2026-12-16 02:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "20261216_0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")
    op.execute("CREATE SCHEMA IF NOT EXISTS private")

    # 1. public.profiles
    op.create_table(
        "profiles",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("account_status", sa.Text(), server_default=sa.text("'active'"), nullable=False),
        sa.Column("avatar_url", sa.Text(), nullable=True),
        sa.Column("bio", sa.Text(), nullable=True),
        sa.Column("city", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("full_name", sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column("institution", sa.Text(), nullable=True),
        sa.Column("occupation", sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column(
            "preferred_localities",
            postgresql.ARRAY(sa.Text()),
            server_default=sa.text("'{}'::text[]"),
            nullable=False,
        ),
        sa.Column("profile_visibility", sa.Text(), server_default=sa.text("'public'"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "account_status IN ('active', 'suspended', 'deactivated')",
            name="ck_profiles_account_status",
        ),
        sa.CheckConstraint(
            "profile_visibility IN ('public', 'private', 'matches_only')",
            name="ck_profiles_profile_visibility",
        ),
        sa.PrimaryKeyConstraint("id", name="profiles_pkey"),
        schema="public",
    )
    op.create_index("ix_profiles_account_status", "profiles", ["account_status"], unique=False, schema="public")

    # Link profiles.id to auth.users(id) on Supabase when auth schema is present
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'auth' AND table_name = 'users'
            ) AND NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'profiles_id_fkey'
            ) THEN
                ALTER TABLE public.profiles
                    ADD CONSTRAINT profiles_id_fkey
                    FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
            END IF;
        END $$
        """
    )

    # 2. private.user_roles (queried by backend/app/services/user_service.py)
    op.create_table(
        "user_roles",
        sa.Column(
            "id",
            sa.Uuid(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("role", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "role IN ('seeker', 'owner', 'moderator', 'admin')",
            name="ck_private_user_roles_role",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["public.profiles.id"],
            name="user_roles_user_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="user_roles_pkey"),
        sa.UniqueConstraint("user_id", "role", name="uq_private_user_roles_user_role"),
        schema="private",
    )
    op.create_index("ix_private_user_roles_user_id", "user_roles", ["user_id"], unique=False, schema="private")

    # 3. public.properties
    op.create_table(
        "properties",
        sa.Column(
            "id",
            sa.Uuid(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("owner_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("property_type", sa.Text(), nullable=False),
        sa.Column("city", sa.Text(), nullable=False),
        sa.Column("locality", sa.Text(), nullable=False),
        sa.Column("approximate_address", sa.Text(), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("total_rent", sa.Integer(), nullable=True),
        sa.Column("per_person_rent", sa.Integer(), nullable=True),
        sa.Column("deposit_amount", sa.Integer(), nullable=True),
        sa.Column("maintenance_amount", sa.Integer(), nullable=True),
        sa.Column("furnishing", sa.Text(), nullable=True),
        sa.Column("occupancy_capacity", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("available_beds", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("gender_preference", sa.Text(), nullable=True),
        sa.Column("food_availability", sa.Text(), nullable=True),
        sa.Column("available_from", sa.Date(), nullable=True),
        sa.Column("listing_status", sa.Text(), server_default=sa.text("'draft'"), nullable=False),
        sa.Column("verification_status", sa.Text(), server_default=sa.text("'not_started'"), nullable=False),
        sa.Column(
            "metadata",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "property_type IN ('entire_flat', 'private_room', 'shared_room', 'pg', 'coliving', 'shared_apartment', 'studio', 'co_living')",
            name="ck_properties_property_type",
        ),
        sa.CheckConstraint(
            "furnishing IS NULL OR furnishing IN ('fully_furnished', 'semi_furnished', 'unfurnished')",
            name="ck_properties_furnishing",
        ),
        sa.CheckConstraint(
            "listing_status IN ('draft', 'active', 'paused', 'rented', 'archived', 'inactive')",
            name="ck_properties_listing_status",
        ),
        sa.CheckConstraint(
            "verification_status IN ('not_started', 'pending_review', 'approved', 'verified', 'rejected')",
            name="ck_properties_verification_status",
        ),
        sa.CheckConstraint("occupancy_capacity >= 1", name="ck_properties_occupancy_capacity"),
        sa.CheckConstraint(
            "available_beds >= 0 AND available_beds <= occupancy_capacity",
            name="ck_properties_available_beds",
        ),
        sa.CheckConstraint("total_rent IS NULL OR total_rent >= 0", name="ck_properties_total_rent"),
        sa.CheckConstraint("per_person_rent IS NULL OR per_person_rent >= 0", name="ck_properties_per_person_rent"),
        sa.CheckConstraint("deposit_amount IS NULL OR deposit_amount >= 0", name="ck_properties_deposit_amount"),
        sa.CheckConstraint("maintenance_amount IS NULL OR maintenance_amount >= 0", name="ck_properties_maintenance_amount"),
        sa.ForeignKeyConstraint(
            ["owner_id"],
            ["public.profiles.id"],
            name="properties_owner_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="properties_pkey"),
        schema="public",
    )
    op.create_index("ix_properties_owner_id", "properties", ["owner_id"], unique=False, schema="public")
    op.create_index(
        "ix_properties_public_discovery",
        "properties",
        ["listing_status", "verification_status", "created_at"],
        unique=False,
        schema="public",
    )
    op.create_index("ix_properties_city_locality", "properties", ["city", "locality"], unique=False, schema="public")
    op.execute("CREATE INDEX ix_properties_lower_city ON public.properties (lower(city))")
    op.execute("CREATE INDEX ix_properties_lower_locality ON public.properties (lower(locality))")
    op.execute("CREATE INDEX ix_properties_lower_property_type ON public.properties (lower(property_type))")
    op.execute(
        "CREATE INDEX ix_properties_effective_rent ON public.properties (COALESCE(per_person_rent, total_rent))"
    )

    # 4. public.property_images
    op.create_table(
        "property_images",
        sa.Column(
            "id",
            sa.Uuid(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("property_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("storage_path", sa.Text(), nullable=False),
        sa.Column("is_primary", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("display_order", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("display_order >= 0", name="ck_property_images_display_order"),
        sa.ForeignKeyConstraint(
            ["property_id"],
            ["public.properties.id"],
            name="property_images_property_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="property_images_pkey"),
        schema="public",
    )
    op.create_index(
        "ix_property_images_property_order",
        "property_images",
        ["property_id", "is_primary", "display_order"],
        unique=False,
        schema="public",
    )

    # 5. public.property_amenities
    op.create_table(
        "property_amenities",
        sa.Column(
            "id",
            sa.Uuid(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("property_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("amenity", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.ForeignKeyConstraint(
            ["property_id"],
            ["public.properties.id"],
            name="property_amenities_property_id_fkey",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="property_amenities_pkey"),
        sa.UniqueConstraint("property_id", "amenity", name="uq_property_amenities_property_amenity"),
        schema="public",
    )
    op.create_index(
        "ix_property_amenities_amenity",
        "property_amenities",
        ["amenity"],
        unique=False,
        schema="public",
    )

    # 6. updated_at triggers for profiles & properties
    op.execute(
        """
        CREATE OR REPLACE FUNCTION public.set_updated_at()
        RETURNS TRIGGER
        LANGUAGE plpgsql
        AS $$
        BEGIN
            NEW.updated_at = CURRENT_TIMESTAMP;
            RETURN NEW;
        END;
        $$;

        CREATE TRIGGER trg_profiles_set_updated_at
            BEFORE UPDATE ON public.profiles
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();

        CREATE TRIGGER trg_properties_set_updated_at
            BEFORE UPDATE ON public.properties
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at();
        """
    )

    # 7. Enable Row-Level Security on all managed tables
    op.execute(
        """
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.property_amenities ENABLE ROW LEVEL SECURITY;
        ALTER TABLE private.user_roles ENABLE ROW LEVEL SECURITY;
        """
    )

    # 8. Supabase roles, private.is_admin(), explicit grants, and RLS policies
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
                -- Lock down private schema & private.user_roles from browser roles
                REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
                GRANT USAGE ON SCHEMA private TO service_role;
                REVOKE ALL ON TABLE private.user_roles FROM PUBLIC, anon, authenticated;
                GRANT ALL ON TABLE private.user_roles TO service_role;

                -- Schema & table privileges for public tables
                GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
                REVOKE ALL ON TABLE public.profiles, public.properties, public.property_images, public.property_amenities FROM PUBLIC;

                GRANT SELECT ON public.profiles TO anon, authenticated;
                GRANT INSERT, UPDATE ON public.profiles TO authenticated;

                GRANT SELECT ON public.properties TO anon, authenticated;
                GRANT INSERT, UPDATE, DELETE ON public.properties TO authenticated;

                GRANT SELECT ON public.property_images TO anon, authenticated;
                GRANT INSERT, UPDATE, DELETE ON public.property_images TO authenticated;

                GRANT SELECT ON public.property_amenities TO anon, authenticated;
                GRANT INSERT, UPDATE, DELETE ON public.property_amenities TO authenticated;

                GRANT ALL ON TABLE public.profiles, public.properties, public.property_images, public.property_amenities TO service_role;

                -- Helper function for admin RLS checks
                CREATE OR REPLACE FUNCTION private.is_admin()
                RETURNS boolean
                LANGUAGE sql
                STABLE
                SECURITY DEFINER
                SET search_path = private, public
                AS $fn$
                    SELECT EXISTS (
                        SELECT 1
                        FROM private.user_roles ur
                        WHERE ur.user_id = auth.uid()
                          AND ur.role = 'admin'
                    );
                $fn$;

                REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon, authenticated;
                GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated, service_role;

                -- public.profiles policies
                DROP POLICY IF EXISTS profiles_select_public_or_own ON public.profiles;
                CREATE POLICY profiles_select_public_or_own ON public.profiles
                    FOR SELECT
                    USING (
                        (account_status = 'active' AND profile_visibility = 'public')
                        OR auth.uid() = id
                        OR private.is_admin()
                    );

                DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
                CREATE POLICY profiles_insert_own ON public.profiles
                    FOR INSERT
                    WITH CHECK (auth.uid() = id);

                DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
                CREATE POLICY profiles_update_own ON public.profiles
                    FOR UPDATE
                    USING (auth.uid() = id OR private.is_admin())
                    WITH CHECK (auth.uid() = id OR private.is_admin());

                -- public.properties policies
                DROP POLICY IF EXISTS properties_select_public_or_owner ON public.properties;
                CREATE POLICY properties_select_public_or_owner ON public.properties
                    FOR SELECT
                    USING (
                        (
                            listing_status = 'active'
                            AND verification_status IN ('approved', 'verified')
                            AND EXISTS (
                                SELECT 1 FROM public.profiles p
                                WHERE p.id = owner_id AND p.account_status = 'active'
                            )
                        )
                        OR auth.uid() = owner_id
                        OR private.is_admin()
                    );

                DROP POLICY IF EXISTS properties_insert_owner ON public.properties;
                CREATE POLICY properties_insert_owner ON public.properties
                    FOR INSERT
                    WITH CHECK (auth.uid() = owner_id);

                DROP POLICY IF EXISTS properties_update_owner_or_admin ON public.properties;
                CREATE POLICY properties_update_owner_or_admin ON public.properties
                    FOR UPDATE
                    USING (auth.uid() = owner_id OR private.is_admin())
                    WITH CHECK (auth.uid() = owner_id OR private.is_admin());

                DROP POLICY IF EXISTS properties_delete_owner_or_admin ON public.properties;
                CREATE POLICY properties_delete_owner_or_admin ON public.properties
                    FOR DELETE
                    USING (auth.uid() = owner_id OR private.is_admin());

                -- public.property_images policies
                DROP POLICY IF EXISTS property_images_select_public_or_owner ON public.property_images;
                CREATE POLICY property_images_select_public_or_owner ON public.property_images
                    FOR SELECT
                    USING (
                        EXISTS (
                            SELECT 1
                            FROM public.properties prop
                            JOIN public.profiles owner_prof ON owner_prof.id = prop.owner_id
                            WHERE prop.id = property_id
                              AND (
                                  (
                                      prop.listing_status = 'active'
                                      AND prop.verification_status IN ('approved', 'verified')
                                      AND owner_prof.account_status = 'active'
                                  )
                                  OR prop.owner_id = auth.uid()
                                  OR private.is_admin()
                              )
                        )
                    );

                DROP POLICY IF EXISTS property_images_write_owner_or_admin ON public.property_images;
                CREATE POLICY property_images_write_owner_or_admin ON public.property_images
                    FOR ALL
                    USING (
                        EXISTS (
                            SELECT 1 FROM public.properties prop
                            WHERE prop.id = property_id
                              AND (prop.owner_id = auth.uid() OR private.is_admin())
                        )
                    )
                    WITH CHECK (
                        EXISTS (
                            SELECT 1 FROM public.properties prop
                            WHERE prop.id = property_id
                              AND (prop.owner_id = auth.uid() OR private.is_admin())
                        )
                    );

                -- public.property_amenities policies
                DROP POLICY IF EXISTS property_amenities_select_public_or_owner ON public.property_amenities;
                CREATE POLICY property_amenities_select_public_or_owner ON public.property_amenities
                    FOR SELECT
                    USING (
                        EXISTS (
                            SELECT 1
                            FROM public.properties prop
                            JOIN public.profiles owner_prof ON owner_prof.id = prop.owner_id
                            WHERE prop.id = property_id
                              AND (
                                  (
                                      prop.listing_status = 'active'
                                      AND prop.verification_status IN ('approved', 'verified')
                                      AND owner_prof.account_status = 'active'
                                  )
                                  OR prop.owner_id = auth.uid()
                                  OR private.is_admin()
                              )
                        )
                    );

                DROP POLICY IF EXISTS property_amenities_write_owner_or_admin ON public.property_amenities;
                CREATE POLICY property_amenities_write_owner_or_admin ON public.property_amenities
                    FOR ALL
                    USING (
                        EXISTS (
                            SELECT 1 FROM public.properties prop
                            WHERE prop.id = property_id
                              AND (prop.owner_id = auth.uid() OR private.is_admin())
                        )
                    )
                    WITH CHECK (
                        EXISTS (
                            SELECT 1 FROM public.properties prop
                            WHERE prop.id = property_id
                              AND (prop.owner_id = auth.uid() OR private.is_admin())
                        )
                    );
            END IF;
        END $$;
        """
    )

    # 9. Bootstrap public.profiles & default 'seeker' role on Supabase Auth signup
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'auth' AND table_name = 'users'
            ) THEN
                CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
                RETURNS TRIGGER
                LANGUAGE plpgsql
                SECURITY DEFINER
                SET search_path = public, private
                AS $fn$
                BEGIN
                    INSERT INTO public.profiles (
                        id,
                        full_name,
                        occupation,
                        account_status,
                        profile_visibility,
                        preferred_localities
                    )
                    VALUES (
                        NEW.id,
                        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
                        '',
                        'active',
                        'public',
                        '{}'::text[]
                    )
                    ON CONFLICT (id) DO NOTHING;

                    INSERT INTO private.user_roles (user_id, role)
                    VALUES (NEW.id, 'seeker')
                    ON CONFLICT (user_id, role) DO NOTHING;

                    RETURN NEW;
                END;
                $fn$;

                DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
                CREATE TRIGGER on_auth_user_created
                    AFTER INSERT ON auth.users
                    FOR EACH ROW
                    EXECUTE FUNCTION public.handle_new_auth_user();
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
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'auth' AND table_name = 'users'
            ) THEN
                DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
            END IF;
        END $$;
        """
    )
    op.execute("DROP FUNCTION IF EXISTS public.handle_new_auth_user();")
    op.execute("DROP FUNCTION IF EXISTS private.is_admin();")

    op.execute("DROP TRIGGER IF EXISTS trg_properties_set_updated_at ON public.properties;")
    op.execute("DROP TRIGGER IF EXISTS trg_profiles_set_updated_at ON public.profiles;")
    op.execute("DROP FUNCTION IF EXISTS public.set_updated_at();")

    op.drop_index("ix_property_amenities_amenity", table_name="property_amenities", schema="public")
    op.drop_table("property_amenities", schema="public")

    op.drop_index("ix_property_images_property_order", table_name="property_images", schema="public")
    op.drop_table("property_images", schema="public")

    op.execute("DROP INDEX IF EXISTS public.ix_properties_effective_rent;")
    op.execute("DROP INDEX IF EXISTS public.ix_properties_lower_property_type;")
    op.execute("DROP INDEX IF EXISTS public.ix_properties_lower_locality;")
    op.execute("DROP INDEX IF EXISTS public.ix_properties_lower_city;")
    op.drop_index("ix_properties_city_locality", table_name="properties", schema="public")
    op.drop_index("ix_properties_public_discovery", table_name="properties", schema="public")
    op.drop_index("ix_properties_owner_id", table_name="properties", schema="public")
    op.drop_table("properties", schema="public")

    op.drop_index("ix_private_user_roles_user_id", table_name="user_roles", schema="private")
    op.drop_table("user_roles", schema="private")

    op.drop_index("ix_profiles_account_status", table_name="profiles", schema="public")
    op.drop_table("profiles", schema="public")
    op.execute("DROP SCHEMA IF EXISTS private;")
