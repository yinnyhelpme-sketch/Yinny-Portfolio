export type StudioGroup = {
  id: string;
  name: string;
  url: string;
  discordUrl: string | null;
  note: string;
};

export const studioGroups: StudioGroup[] = [
  {
    id: "993975684",
    name: "Dovetail Studios",
    url: "https://www.roblox.com/communities/993975684/Dovetail-Studios#!/about",
    discordUrl: "https://discord.com/invite/xdmeqpaWWT",
    note: "Community Manager · 35+ members"
  },
  {
    id: "212251875",
    name: "1+ Speed Hub",
    url: "https://www.roblox.com/communities/212251875/1-Simulator#!/about",
    discordUrl: "https://discord.gg/sPvb7f2kbE",
    note: "Administrator · 2.2K members"
  },
  {
    id: "348801278",
    name: "Big Cluck Studios",
    url: "https://www.roblox.com/communities/348801278/Big-Cluck-Studios#!/about",
    discordUrl: null,
    note: "Studio community"
  },
  {
    id: "187288153",
    name: "ILGames x Eggs",
    url: "https://www.roblox.com/communities/187288153/ILGames-x-Eggs#!/about",
    discordUrl: null,
    note: "Studio community"
  }
];

export const standaloneExperience = {
  placeId: "87468080405188",
  url: "https://www.roblox.com/games/87468080405188/Home-Alone-Anomalies",
  sourceGroupId: null,
  sourceGroupName: null
};


export type ExperienceRole = "Owner" | "Administrator" | "Community Manager" | "Moderator" | "Trial Moderator" | "Former";

export type DiscordExperience = {
  id: string;
  name: string;
  members: string;
  role: ExperienceRole;
  discordUrl: string;
  gameName?: string;
  gameNote?: string;
  averageCcu?: string;
  robloxUrl?: string;
  robloxUrlLabel?: "Roblox game" | "Roblox group";
  iconUrl?: string;
  detail?: string;
};

// Member counts and CCU ranges below are supplied portfolio figures, not live-synced metrics.
export const discordExperiences: DiscordExperience[] = [
  {
    id: "blockadain-assistance-of-doom",
    name: "Blockadain Assistance of Doom",
    members: "2.4K members",
    role: "Owner",
    discordUrl: "https://discord.gg/Q9wncxYNVF"
  },
  {
    id: "one-plus-speed-hub",
    name: "1+ Speed Hub",
    members: "2.2K members",
    role: "Administrator",
    discordUrl: "https://discord.gg/sPvb7f2kbE",
    robloxUrl: "https://www.roblox.com/communities/212251875/1-Simulator#!/about",
    robloxUrlLabel: "Roblox group"
  },
  {
    id: "home-alone",
    name: "Home Alone",
    members: "1K members",
    role: "Community Manager",
    discordUrl: "https://discord.com/invite/zaJzxr2y2Z",
    gameName: "Home Alone",
    averageCcu: "1K–5K CCU",
    robloxUrl: "https://www.roblox.com/games/87468080405188/Home-Alone-Anomalies",
    robloxUrlLabel: "Roblox game"
  },
  {
    id: "hallways",
    name: "Hallways",
    members: "75+ members",
    role: "Community Manager",
    discordUrl: "https://discord.com/invite/VUgqrZ83Xm",
    gameName: "Hallways",
    gameNote: "Upcoming game"
  },
  {
    id: "qcold-studio",
    name: "Qcold Studio",
    members: "40+ members",
    role: "Community Manager",
    discordUrl: "https://discord.com/invite/q2JK9uFmDv",
    gameName: "Coin Clicker",
    detail: "Built the Discord server."
  },
  {
    id: "pawlos-studio",
    name: "Pawlo’s Studio",
    members: "7K members",
    role: "Moderator",
    discordUrl: "https://discord.com/invite/pawlo-s-studio-1030363415543283754"
  },
  {
    id: "merge-a-nuke",
    name: "Merge A Nuke",
    members: "15K members",
    role: "Former",
    discordUrl: "https://discord.com/invite/KCav5NgCfE",
    detail: "Previous position; resigned."
  },
  {
    id: "the-battlefront",
    name: "The Battlefront",
    members: "5.4K+ members",
    role: "Moderator",
    discordUrl: "https://discord.gg/SAFk5eK4te"
  },
  {
    id: "break-and-steal-an-egg",
    name: "Break and Steal An Egg!",
    members: "90K+ members",
    role: "Moderator",
    discordUrl: "https://discord.com/invite/q6EF45XFkS",
    gameName: "Break and Steal An Egg!",
    averageCcu: "50K–150K+ CCU"
  },
  {
    id: "dovetail-studios",
    name: "Dovetail Studios",
    members: "35+ members",
    role: "Community Manager",
    discordUrl: "https://discord.com/invite/xdmeqpaWWT",
    robloxUrl: "https://www.roblox.com/share/g/993975684",
    robloxUrlLabel: "Roblox group"
  },
  {
    id: "prehistoric-farm",
    name: "Prehistoric Farm",
    members: "30K+ members",
    role: "Trial Moderator",
    discordUrl: "https://discord.gg/prehistoric",
    robloxUrl: "https://www.roblox.com/share/g/327851283",
    robloxUrlLabel: "Roblox group",
    iconUrl: "/assets/prehistoric-farm-icon.png",
    detail: "Roblox group shared with Gardening Odyssey."
  },
  {
    id: "gardening-odyssey",
    name: "Gardening Odyssey",
    members: "2K+ members",
    role: "Trial Moderator",
    discordUrl: "https://discord.gg/gardeningodyssey",
    robloxUrl: "https://www.roblox.com/share/g/327851283",
    robloxUrlLabel: "Roblox group",
    iconUrl: "/assets/gardening-odyssey-icon.png",
    detail: "Owned by the same Roblox group as Prehistoric Farm."
  }
];
