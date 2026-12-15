# v7: button alignment (14 Dec 2026)

Asked for by Xaman during xApp review. Live at https://xrplhome.io/bean-buddy/xapp/ since 14 Dec 2026 and checked in Xaman.

Built on Cultivate's v6 build. Only the button layout changed: no data, sign-in, link or wording changes.

## What changed
- Today card: "See all games" and "Open Play" are two equal buttons on one line (same width, height, shape and top edge).
- Showcase Parade card: "See the entries" and "Vote on Beanville" are matched the same way.
- Bean card: "Dress this BEAN in the Closet" and "View NFT on XRPL explorer" are both full width and the same style, stacked.

## Code change (to fold into the source)
- `OpenBtn` (src/ui.tsx) takes two optional props:
  - `onPress`: run an in-app action instead of opening a Beanville page (no arrow shown).
  - `fill`: equal-width button for a row (flex 1, flexBasis 0, minHeight 48, marginTop 0, font 16).
- Today and Parade rows: `<View style={{flexDirection:'row', alignItems:'stretch', gap:10, marginTop:12}}>` holding two `OpenBtn fill` (the left one with `onPress`, the right one `primary`), in place of Chip + OpenBtn.
- Bean card: a `<View style={{marginTop:8}}>` holding `OpenBtn page="closet" wide` and `OpenBtn wide` with `onPress` for the explorer link, in place of the row + Chip.

## Note
The source in this repo is still the 2 Dec v5 source. Cultivate will push the current source (v6 + this change) so the repo matches the live app.
