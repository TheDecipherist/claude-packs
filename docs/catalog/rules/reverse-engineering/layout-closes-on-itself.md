<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A layout is proved by arithmetic that closes and was not used to fit it

`layout-closes-on-itself`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/layout-closes-on-itself.md)

A stride read from two records fits those two records. A stride whose widths sum, whose count lands on the next table and whose chain closes was not tuned to anything, and the guess cannot fake it.

Always do:
- Count a closure the layout was not tuned to as an independent proof: base + count x stride lands on the next table, field widths sum to the stride, a pointer chain `offset[N] + size*count = offset[N+1]` holds link for link, sections tile the image.
- Count a count the guess was tuned to as one source, never two.
- Make counts agree including the holes, and state the decode coverage and the shape of the undecoded remainder.
- Run every container checksum over every record, n of n, and inspect the odd and last records.
- Close every step table on its printed maximum.
- Call a layout done only when every record is written as a byte sum to its length, with the residual stated.
- Prefer a structure a wrong record size cannot produce (loops halving against roots an octave apart).
- Take a field's width from the firmware's loop counter or copy length, not from its largest stored value.
- Find a checksum's algorithm by trying the standard CRC family and plain sums on one record, take the one the data-path chip implies, then run it over every record.

Never do:
- Call a layout proved because the arithmetic that chose it adds up.
