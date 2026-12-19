"""Store optional WhatsApp usernames on contacts."""

import sqlalchemy as sa

from alembic import op

revision = "0323_contact_whatsapp_username"
down_revision = "0322_contract_checklist"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("contacts", sa.Column("whatsapp_username", sa.String(35), nullable=True))
    bind = op.get_bind()
    if bind.dialect.name == "mssql":
        op.execute("""
            DECLARE @constraint_name sysname;
            SELECT @constraint_name = kc.name
            FROM sys.key_constraints AS kc
            JOIN sys.indexes AS ix
              ON ix.object_id = kc.parent_object_id AND ix.index_id = kc.unique_index_id
            JOIN sys.index_columns AS ic
              ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
            JOIN sys.columns AS col
              ON col.object_id = ic.object_id AND col.column_id = ic.column_id
            WHERE kc.parent_object_id = OBJECT_ID(N'contacts')
              AND kc.type = 'UQ' AND ix.is_disabled = 0 AND ic.key_ordinal > 0
            GROUP BY kc.name
            HAVING COUNT(*) = 2
               AND SUM(CASE WHEN col.name IN (N'client_id', N'email') THEN 1 ELSE 0 END) = 2;
            IF @constraint_name IS NOT NULL
            BEGIN
                DECLARE @drop_sql nvarchar(max) =
                    N'ALTER TABLE contacts DROP CONSTRAINT ' + QUOTENAME(@constraint_name);
                EXEC sys.sp_executesql @drop_sql;
                CREATE UNIQUE INDEX uq_contacts_client_email
                    ON contacts (client_id, email) WHERE email IS NOT NULL;
            END
        """)


def downgrade() -> None:
    if op.get_bind().dialect.name == "mssql":
        op.execute("""
            IF EXISTS (
                SELECT 1 FROM sys.indexes
                WHERE object_id = OBJECT_ID(N'contacts') AND name = N'uq_contacts_client_email'
            )
            BEGIN
                DROP INDEX uq_contacts_client_email ON contacts;
                ALTER TABLE contacts ADD CONSTRAINT uq_contacts_client_email UNIQUE (client_id, email);
            END
        """)
    op.drop_column("contacts", "whatsapp_username")
