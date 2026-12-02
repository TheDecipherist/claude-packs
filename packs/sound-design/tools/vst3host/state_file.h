// `--state <file>`: a file handed to the component's setState as the plugin loads, before the controller mirrors the
// component's state (session.h's openController). For a plugin whose chain or routing is state rather than parameters:
// a multi-effect's slots, which no host parameter can set. The file's bytes as they are; a file starting `<?xml` is
// wrapped as JUCE's copyXmlToBinary block ("VC2!", the size, the text, a nul), which is what a JUCE plugin's
// setStateInformation reads. The plugin's answer is printed: REFUSED means it did not take the file.
#pragma once
#include "public.sdk/source/common/memorystream.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>

namespace statefile {
/** The bytes setState is given for a file's: an XML file wrapped as a JUCE binary block, any other as it is. */
inline std::string blockOf (std::string bytes) {
    if (bytes.rfind ("<?xml", 0) != 0) return bytes;
    const auto size = static_cast<std::uint32_t> (bytes.size() + 1);
    std::string block = "VC2!";
    block.append (reinterpret_cast<const char*> (&size), sizeof (size));
    block += bytes;
    block.push_back ('\0');
    return block;
}

/** The file to `component`'s setState, with the plugin's answer said; nothing when `path` is empty. */
inline void load (Steinberg::Vst::IComponent* component, const std::string& path) {
    using namespace Steinberg;
    if (path.empty() || component == nullptr) return;
    std::ifstream in (path, std::ios::binary);
    if (! in) {
        std::printf ("  state: cannot read %s\n", path.c_str());
        return;
    }
    const auto bytes = blockOf (std::string ((std::istreambuf_iterator<char> (in)), std::istreambuf_iterator<char>()));
    MemoryStream stream;
    int32 written = 0;
    stream.write (const_cast<char*> (bytes.data()), static_cast<int32> (bytes.size()), &written);
    stream.seek (0, IBStream::kIBSeekSet, nullptr);
    const auto taken = component->setState (&stream);
    std::printf ("  state: %s, %d bytes, %s\n", path.c_str(), static_cast<int> (bytes.size()),
                 taken == kResultOk ? "taken" : "REFUSED");
}
} // namespace statefile
