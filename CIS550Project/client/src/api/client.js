import axios from 'axios'

// Points at your Express server (server.js). Set VITE_API_BASE_URL in a
// .env file at the project root — see .env.example.
const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

// The cross-dataset analytics routes (bang_for_buck, city_leaderboard,
// county_market_profile) aggregate whole-state slices and can take well over
// 15s cold. At the old timeout axios aborted them mid-flight and the card had
// nothing to show. Requests are cached client-side now, so only the first call
// per set of filters pays this cost.
export const apiClient = axios.create({
  baseURL,
  timeout: 60000,
})

export default apiClient
