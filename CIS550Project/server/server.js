const express = require('express');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');

const app = express();
app.use(cors({
  origin: '*',
}));

//routes
//Search functionality
app.get('/safe_haven_search', routes.safe_haven);
//Crime stats by location
app.get('/crime_stats', routes.crime_stats);
//Analytics functionality
app.get('/crime_seasonality', routes.crime_seasonality);
app.get('/bang_for_buck', routes.bang_for_buck);
app.get('/neighborhood_recommendations', routes.neighborhood_recommendations);
app.get('/city_leaderboard', routes.city_leaderboard);
app.get('/county_market_profile', routes.county_market_profile);
app.get('/crime_trend', routes.crime_trend);
//Census stats by location
app.get('/census_stats', routes.census_stats);
//Property details popup
app.get('/property_details', routes.property_details);
//Basic property search/browse
app.get('/property_search', routes.property_search);

// Lookup of the county based on the state and city
app.get('/city_county_lookup', routes.city_county_lookup);


app.listen(config.server_port, () => {
  console.log(`Server running at http://${config.server_host}:${config.server_port}/`)
});

module.exports = app;