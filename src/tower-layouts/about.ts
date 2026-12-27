import type { AboutText } from '~/layout-viewer/Frame'

const BUILT = '25 Dec 2026' // the Tower data's own build; list.json carries the same date

export const TOWER_ABOUT: AboutText = {
  title: 'About the Tower layouts',
  items: [
    [
      'What',
      `Every layout of the Tower of Sisyphus in the PC version: 27,912 layouts from three generators. Phase 1 and phase 2 have their own; phase 3's layouts are used for every phase from 3 on. Each phase is one layout, ended by its boss room's elevator. The game's own folders split them by two flag digits that aren't matched to the game's flags yet, so the list shows the folder as it is: most layouts sit in folder 10. Built ${BUILT} for the PC version (build of 25 Apr 2023).`,
    ],
    [
      'Climb',
      "Phase 1's rooms link door to door from TT_Bottom_00 to the boss. In phases 2 and 3 every door is registered on the hub TT_Cavern_00, so the climb is the main-path rooms by height, from the start to the boss. Side rooms are the layout's rooms off that climb. Metres up are the boss room's height over the start room: it varies only in phase 1, where the rooms chain door to door.",
    ],
    [
      'Slots',
      "A phase's climbs share one skeleton of slots. Some always hold the same room; the others draw from a pool. Climb steps shows one phase's slots and the rooms each can hold: pick one to keep the layouts that have it there. The game's folders and templates aren't filters, because the slots show what they change: the Climax room is the midpoint template, and in phase 3 the starter room and the reward rooms are the starter and variety templates.",
    ],
    [
      'SuperWeapon orb',
      "The SuperWeapon room's orb decides which climbs a save loads: phase 1 by the first visit's orb, phases 2 and 3 by the third visit's. Once it's shot, that room is gone from the phase's climbs; the room can be left without shooting it, so a save can keep it. The list opens on the climbs after the orb is shot, and switches to those before. A forced layout has to come from the climbs the save's orbs select. The developer trailer's short climbs aren't listed.",
    ],
    [
      'Ratings',
      "Rate a room or a whole room type as fast, slow or excluded. A layout's rating is its climb's slow rooms minus its fast ones (lower is better); a layout with an excluded room on its climb is hidden. A room's own rating wins over its type's. Mark layouts as picks or rejects. Ratings stay in this browser only: Copy my ratings gives them as text for Discord, and Import reads such text back, so a group can pool what it found.",
    ],
    [
      'Discord',
      "Copy for Discord gives a layout as three lines: what a runner sees, then the data needed to find it in the files and force it later (generator, folder, variant, file and index, the climb's room numbers, the side rooms).",
    ],
    [
      'Not yet',
      "Forcing a Tower layout in game, as SpeedrunKit does for story biomes isn't available yet. Shops, items and weapon drops are rolled in play and aren't part of a layout.",
    ],
    [
      'Who',
      "A fan-made tool, not affiliated with Housemarque or Sony Interactive Entertainment. Maps are drawn by our own code from the PC version's layout data. The logo and pictures belong to Housemarque and Sony Interactive Entertainment and come from the Returnal press kit. Source: github.com/0-vortex/returnal-tools.",
    ],
  ],
}
