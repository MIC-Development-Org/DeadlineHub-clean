import ambientForest from '../assets/timer/ambient-forest.webp';
import ambientHill from '../assets/timer/ambient-hill.jpg';
import ambientSunset from '../assets/timer/ambient-sunset.jpg';
import animeCity from '../assets/timer/anime-city.jpg';
import animeNight from '../assets/timer/anime-night.jpg';
import animeRiverside from '../assets/timer/anime-riverside.jpg';

export const TIMER_BACKGROUNDS = {
  ambient: [
    { id: 'ambient-forest', label: 'Forest Valley', src: ambientForest },
    { id: 'ambient-hill', label: 'Sunlit Valley', src: ambientHill },
    { id: 'ambient-sunset', label: 'Alpine Sunset', src: ambientSunset },
  ],
  anime: [
    { id: 'anime-city', label: 'City at Dusk', src: animeCity },
    { id: 'anime-night', label: 'Meteor Shower', src: animeNight },
    { id: 'anime-riverside', label: 'Riverside', src: animeRiverside },
  ],
};

export const DEFAULT_TIMER_BACKGROUNDS = {
  ambient: 'ambient-forest',
  anime: 'anime-city',
};
