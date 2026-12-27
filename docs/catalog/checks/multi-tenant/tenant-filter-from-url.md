<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# tenant-filter-from-url

`tenant-filter-from-url`, a lesson check of the `multi-tenant` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/multi-tenant/checks/tenant-filter-from-url.json)

A query that takes its key from the URL and carries no tenant key reads or writes any tenant.

The rule it holds: [no-role-crosses-a-tenant](../../rules/multi-tenant/no-role-crosses-a-tenant.md).

It reads `**/routes/**/*.ts`, `**/routes/**/*.js`, `**/app/api/**/route.ts`, `**/*.go`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/*_test.go`.

## The pattern

Flags ``.

```
\b(?:queryOne|updateOne|deleteOne|updateMany|deleteMany|findOne|findOneAndUpdate)(?:<[^(]*?>)?\(\s*'[\w-]+'\s*,\s*\{(?:(?!company_id|tenant_id|org_id|account_id|\.\.\.)[^{}])*(?:req\.params|\bslug\b)(?:(?!company_id|tenant_id|org_id|account_id|\.\.\.)[^{}])*\}|\.(?:FindOne|Find|UpdateOne|UpdateMany|DeleteOne|DeleteMany|ReplaceOne|FindOneAndUpdate|FindOneAndDelete|FindOneAndReplace|CountDocuments)\(\s*\w+\s*,\s*bson\.[MD]\{(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^{}]|\{(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^{}])*\})*(?:\.PathValue\(|chi\.URLParam\(|mux\.Vars\(|\.Param\(|\.Params\(|\.URL\.Query\(\)|\.Query\(")(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^{}]|\{(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^{}])*\})*\}|\.(?:Query|QueryRow|Exec|QueryContext|QueryRowContext|ExecContext)\(\s*(?:\w+\s*,\s*)?"(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^"\n])*\b(?:WHERE|where)\b(?:(?!company_id|tenant_id|org_id|account_id|CompanyID|TenantID|OrgID|AccountID)[^"\n])*"\s*,[^\n]*(?:\.PathValue\(|chi\.URLParam\(|mux\.Vars\(|\.Param\(|\.Params\(|\.URL\.Query\(\)|\.Query\(")
```

## Refused

```
await deleteOne('companies', { slug: req.params.slug });
```

## Passes

```
await deleteOne('companies', { slug: req.params.slug, company_id: user.company_id });
```
