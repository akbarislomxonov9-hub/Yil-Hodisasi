export interface UserPublicProfile {
  id: string;
  username: string;
  createdAt: string;
  starsGiven: number;
  researchCount: number;
  lastYear: number | null;
}

export interface CommunityReview {
  id: string;
  userId: string | null;
  username: string;
  year: number;
  rating: number;
  text: string;
  createdAt: string;
}

export interface CommunitySettings {
  showUserCountOnSite: boolean;
  showLeaderboardOnSite: boolean;
}

export interface CommunityPublicSnapshot {
  settings: CommunitySettings;
  userCount: number | null;
  leaderboard: Array<{
    id: string;
    username: string;
    starsGiven: number;
    researchCount: number;
    createdAt: string;
  }>;
  reviews: CommunityReview[];
}

export interface AdminStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
}

export interface AdminDashboardPayload {
  stats: {
    totalUsers: number;
    totalStars: number;
    totalReviews: number;
    averageRating: number;
  };
  settings: CommunitySettings;
  users: UserPublicProfile[];
  reviews: CommunityReview[];
}

export interface AuthResponse {
  token: string;
  user: UserPublicProfile;
}

export const QUICK_REVIEWS: string[] = [
  'Juda zo‘r va qiziqarli tarixiy ma’lumotlar!',
  'Tug‘ilgan yilim haqida ko‘p yangi narsalarni bildim.',
  'Ajoyib sayt, dizayni va musiqasi juda yoqdi!',
];
