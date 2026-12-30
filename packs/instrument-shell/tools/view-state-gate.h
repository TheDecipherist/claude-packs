// view-state-gate: the plug-in's window closed and opened again opens as it was closed (rule editor-reopens-where-it-was).
// The project gives a Host and this judges it; it uses the standard library only, so it fits any framework.
//
//   struct Host
//   {
//       bool open();                        // the editor made as the host makes it, on the desktop
//       void close();                       // the editor deleted as the host deletes it
//       void move();                        // by clicks: another layer, page, tab and sub-tab than the first ones
//       std::vector<std::string> place();   // where the user is, one "key: value" line a fact
//       void forget();                      // drops the kept view state: the plant view-state-not-restored
//       bool reload();                      // saved, loaded into a new processor, its editor opened (the old one closed)
//   };
//
//   const auto report = viewstate::judge (host, plant);   // plant: "" or viewstate::kPlant
//   report.ok, report.text ("GREEN view state ..." or "RED view state" and each line lost)
#pragma once

#include <algorithm>
#include <string>
#include <string_view>
#include <vector>

namespace viewstate
{
inline constexpr std::string_view kPlant = "view-state-not-restored";

struct Report
{
    bool ok = false;
    std::string text;
};

/** The first line of `was` that `now` does not hold, added to `faults`. */
inline void compare (std::string& faults, std::string_view step, const std::vector<std::string>& was,
                     const std::vector<std::string>& now)
{
    for (const auto& line : was)
        if (std::find (now.begin(), now.end(), line) == now.end())
        {
            faults += std::string (step) + ": '" + line + "' was lost\n";
            return;
        }
}

template <typename Host>
Report judge (Host& host, std::string_view plant)
{
    if (! plant.empty() && plant != kPlant)
        return { false, "RED view state: no plant named " + std::string (plant) };
    if (! host.open())
        return { false, "RED view state: the window did not open" };
    const auto first = host.place();
    host.move();
    const auto moved = host.place();
    if (moved == first)
        return { false, "RED view state: move() left the place as it was, so nothing is proved" };
    std::string faults;
    host.close();
    if (plant == kPlant)
        host.forget();
    if (! host.open())
        return { false, "RED view state: the window did not open again" };
    compare (faults, "closed and opened", moved, host.place());
    if (! host.reload())
        return { false, "RED view state: the saved project did not reopen" };
    if (plant.empty())
        compare (faults, "the project reloaded", moved, host.place());
    host.close();
    if (! faults.empty())
        return { false, "RED view state\n" + faults };
    return { true, "GREEN view state: reopened as closed, and after the project was saved and reloaded" };
}
} // namespace viewstate
