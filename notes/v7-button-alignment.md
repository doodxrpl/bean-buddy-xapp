# v7: button alignment (14 Dec 2026)

Asked for by Xaman during xApp review. Live at https://xrplhome.io/bean-buddy/xapp/ since 14 Dec 2026 and checked in Xaman.

Built on Cultivate's v6 build. Only the button layout changed: no data, sign-in, link or wording changes.

## What changed
- Today card: "See all games" and "Open Play" are two equal buttons on one line (same width, height, shape and top edge).
- Showcase Parade card: "See the entries" and "Vote on Beanville" are matched the same way.
- Bean card: "Dress this BEAN in the Closet" and "View NFT on XRPL explorer" are both full width and the same style, stacked.

## Live files
The exact files running on xrplhome.io are in [live-build/v7](../live-build/v7):
- `index.html` and `index-a4f74a4cacfb9d73e8e1ff707eb924b4.js` (served from `bean-buddy/xapp/` and `bean-buddy/xapp/_expo/static/js/web/`)
- `patch-v6-to-v7.py`: the exact change made to the v6 build
- `FILES.sha256`: checksums of the two live files
- before/after screenshots

## Code change (to fold into the source)
- `OpenBtn` (src/ui.tsx) takes two optional props:
  - `onPress`: run an in-app action instead of opening a Beanville page (no arrow shown).
  - `fill`: equal-width button for a row (flex 1, flexBasis 0, minHeight 48, marginTop 0, font 16).
- Today and Parade rows: `<View style={{flexDirection:'row', alignItems:'stretch', gap:10, marginTop:12}}>` holding two `OpenBtn fill` (the left one with `onPress`, the right one `primary`), in place of Chip + OpenBtn.
- Bean card: a `<View style={{marginTop:8}}>` holding `OpenBtn page="closet" wide` and `OpenBtn wide` with `onPress` for the explorer link, in place of the row + Chip.

## Source status
The app source in this repo (src/, App.tsx) is the 2 Dec v5 source. The v6 source plus this change is the next source update.
