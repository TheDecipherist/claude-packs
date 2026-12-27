<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# modsec-no-blanket-off

`modsec-no-blanket-off`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/modsec-no-blanket-off.json)

ctl:ruleEngine=Off or SecRuleEngine Off for a path turns the WAF off exactly where it is needed. Exclude one rule for one URI with ctl:ruleRemoveById.

The rule it holds: [modsecurity-tuning](../../rules/nginx/modsecurity-tuning.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags `m`.

```
ctl:ruleEngine=Off|^\s*SecRuleEngine\s+Off\b
```

## Refused

```
SecRule REQUEST_URI "@beginsWith /api" "id:1000,phase:1,pass,nolog,ctl:ruleEngine=Off"
```

## Passes

```
SecRule REQUEST_URI "@beginsWith /api/orders" "id:999100,phase:1,pass,nolog,ctl:ruleRemoveById=942100"
```
