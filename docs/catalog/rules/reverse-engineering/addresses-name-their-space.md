<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every address names its space, and a table its bounds

`addresses-name-their-space`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/addresses-name-their-space.md)

Always do:
- Say what each address is: a file offset, a CPU address, a physical address, `seg:off`, a DSP `P:`, `X:` or `Y:` address, or a word index. Record the load map, and prove a base by scoring.
- Read a strictly rising run of 16-bit values as a pointer table or paired bytes until shown otherwise, never as a curve: check whether its values are CPU addresses in its own bank first.
- Find a table's own start and end before reading it. A `[FW]` tag covers the bytes, the boundary and the role separately.
- Index records by their marker over the whole image, and state the count and the gaps. A scan of one range found 47 of 174.
- Make an unpacked image answer "was this address ever written?". A zero read past where the loader stopped is unknown, and one blocked a law for a whole phase.
- Print a table and check a known parameter before publishing what a field means. A compare instruction alone got min and max backwards.
- Re-derive a field per block: one table's bytes can change meaning partway through.
- Name the image with its address: its name, version and md5. A later firmware may be a recompile that shifts every address, and a version string in an image is not its version: find the code that reports it.
- Keep a marker hit only when a neighbour sits one stride away, on the grid. Scanning every word offset returns each real label three times, once right and twice shifted.
- Read a section table's offsets as possibly into the decompressed image. A carve at the compressed offset looks plausible and never checksums.
- Test a byte that groups like categories (0,0,0,0,1,1,2,2) as the high byte of a rising 16-bit curve before calling it an enum.
- Count a table's targets that fall beyond the image; when most do, record the data as undumped and stop fitting inside the image.

Never do:
- Read a stride across a segment: that invented a 2469-entry table.
- Trust "exactly twice" from two or three points. A wrong index looks like a scale factor.
- Call a block compressed or empty before reading what loads it. A 3-byte header in each bank had shifted the alignment.
- Take "it disassembles" as proof of code: count the undecodable words against a baseline.
