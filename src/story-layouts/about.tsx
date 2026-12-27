import type { AboutText } from '~/layout-viewer/Frame'
import { BUILT } from '~/layout-viewer/rooms'

export const LAWYERBODOH_URL = 'https://discord.com/users/640996958823120898'
export const BOARD_URL = 'https://miro.com/app/board/uXjVH-hkfgI=/?share_link_id=129087451010'

export const STORY_ABOUT: AboutText = {
  title: 'About these layouts',
  items: [
    [
      'Credits',
      <>
        {'Runners mapped these layouts by hand long before anything was computed. '}
        <a href={LAWYERBODOH_URL} target="_blank" rel="noopener">
          lawyerbodoh
        </a>
        {' spent a week building a '}
        <a href={BOARD_URL} target="_blank" rel="noopener">
          Miro board
        </a>
        {' of the Overgrown Ruins route from in-game map crops: every room that can come next, step by step, each with a name. It is the inspiration for this page, and the route steps above the list are that board generated from the game files. '}
        {'Biome code names follow '}
        <a href="https://www.beneaththewaves.net/Projects/Returnal.html" target="_blank" rel="noopener">
          Ben Lincoln's table
        </a>
        {'.'}
      </>,
    ],
    [
      'What',
      `Every layout of the story states a run plays: Overgrown Ruins' tutorial (its first visit, 150) and true biome 1 (story state 100100000000, FirstPlay and ChaserIntro: the cycle after the tutorial, 150), and the first visit to each other biome (1,100). For every other story state of biomes 1 to 6, the one layout SpeedrunKit gives it by default: the shortest route, or with none the most max-health pickups. Built ${BUILT} for the PC version (build of 25 Apr 2023).`,
    ],
    [
      'List',
      'Filters, search, sort and route steps live in the page address: copy it to share a filtered list or keep it as a bookmark. The list also remembers your last filters. Every map opens in its own tab.',
    ],
    [
      'Rooms',
      "To recognise a room across layouts, each has a colour by kind (start, story and tutorial, corridor, main room, locks down, reward, shop, pre-boss, boss, biome exit), lighter where its floor is higher; rooms off the route are dimmed. The strip under a map shows the route as room cards, each room drawn the same way up in every layout, with the door the route comes in by (green) and the one it goes out by (amber); the Cards button switches it to names, on the map and in the list's route steps.",
    ],
    [
      'Map',
      "Rooms are drawn from each room's map mesh in the game files, seen from above: the ground the game builds its map from. The few rooms with no map mesh (the Derelict Citadel boss arena, Abyssal Scar's outer caverns) are drawn around their doors and pickups, with a dashed rim. The shapes are read from the files and not yet compared with the in-game map by players. The amber line is the route, numbered in the order a run enters each room. A dashed amber line has no door: a teleporter, an eagle nest, or the Derelict Citadel judge room. Pieces joined only that way sit far apart in the world; they are drawn side by side, in route order. Up is the world's +X; ⟳ rotates.",
    ],
    [
      'Route',
      "From the start room through every stop the boss door needs, as a runner gave them, in the cheapest allowed order. Overgrown Ruins, true biome 1: AF_Altar_00 before the xeno device at AF_Reward_opened, the melee sword at AF_ExitDesert_00, the item at AF_Reward_Sacrifice where the layout has one, then AF_Altar_BossKey_01. Derelict Citadel: the tower climb, then the teleport down to the bridge. Echoing Ruins: both key altars, then the boss. Fractured Wastes (no boss room): the three key rooms, then the door at IC_BiomeExit_00. Abyssal Scar: the Delphic Visor, then the boss key among its cubes, then the altar UR_Altar_BossKey_00 (a guess, not confirmed: about 2 km more on every route) and the boss. The tutorial and Crimson Wastes go straight to the boss. Routes use the teleporters where they save the walk, each counted as 60 m when choosing (5 to 10 s); a teleport is drawn as a dashed jump, and the metres are the ones walked. Derelict Citadel's central tower is marked fast or slow by its lower floor (CI_CentralTower_Floor_05 has 6 grapple hooks and a floater, Floor_06 has 1 and 1), a reading not yet checked in game; the route metres don't count its climb of about 220 m. Metres are straight lines between room centres: a rough guide.",
    ],
    [
      'Score',
      'The list ranks layouts by Score: metres walked, plus 60 m per teleport (5 to 10 s) and 250 m per expected lockdown (about 30 s at 8 m/s). Both weights are assumptions, not timed. Expected lockdowns adds each room of the route once at its chance of locking: 1 for a room that locks down, k/n for a room where k of n templates carry a lockdown, a rough figure since the game drops some templates before drawing.',
    ],
    [
      'Counts',
      "Lockdowns are expected, not all tried in game: a room locks only while a lockdown carrier is in it (an enemy modifier, a materializer, an arena wave tracker). Lockdowns are the rooms that lock on every first visit or when their arena starts; Maybe, the rooms where the encounter drawn decides. Overgrown Ruins' relay rooms count as lockdowns because runners saw them lock every time. A cleared room stays cleared for the rest of the visit, so a room counts once. Placed by the layout: exactly where the game puts them. In the room maps: per room, without positions. Room variants are rolled each run, so enemy spawn points and rooms with hazards are a range. Enemy drops and chest contents are not counted.",
    ],
    [
      'Names',
      'Silphium, Resin and the other pickup names are read from class names and not checked in game. "Clarity" (ColCur_Clarity) may be ether. Grapple spots are HookShotBonus locators. Room nicknames come from src/layout-viewer/nicknames.ts.',
    ],
    [
      'Seed',
      "On PC, SpeedrunKit fixes a biome's layout to a seed: copy the SpeedrunKit line into your set. The game's own HMQ.LevelGenCacheForcedSeed does the same for one load.",
    ],
    [
      'Who',
      "A fan-made tool, not affiliated with Housemarque or Sony Interactive Entertainment. Maps are drawn by our own code from the PC version's layout data. The logo and pictures belong to Housemarque and Sony Interactive Entertainment and come from the Returnal press kit. Source: github.com/0-vortex/returnal-tools.",
    ],
  ],
}
