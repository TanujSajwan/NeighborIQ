const { Pool, types } = require('pg');
const config = require('./config.json')

// Override the default parsing for BIGINT (PostgreSQL type ID 20)
types.setTypeParser(20, val => parseInt(val, 10)); //DO NOT DELETE THIS

// Create PostgreSQL connection using database credentials provided in config.json
// Do not edit. If the connection fails, make sure to check that config.json is filled out correctly
const connection = new Pool({
  host: config.rds_host,
  user: config.rds_user,
  password: config.rds_password,
  port: config.rds_port,
  database: config.rds_db,
  ssl: {
    rejectUnauthorized: false,
  },
});
connection.connect((err) => err && console.log(err));

// RDS closes connections that have been sitting idle in the pool. pg surfaces
// that as an 'error' event on the pooled client, and an 'error' event with no
// listener is fatal in Node — the whole server exits with ECONNRESET and every
// subsequent request fails. Handling it lets the pool discard the dead client
// and open a fresh one on the next query, which is what it already knows how
// to do. Credentials and pool options above are untouched.
connection.on('error', (err) => {
  console.log('Idle PostgreSQL client error (pool will reconnect):', err.message);
});

//Converts string to TitleCase
function toTitleCase(str) {
  if (!str) return null;
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/********************************************
 * real-estate, crime and census app routes *
 ********************************************/
// ROUTE 1: GET /safe_haven
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
// 3. min_year: optional input, defaults to 1980 (crime dataset min year).
// 4. max_year: optional input, defaults to 2014 (crime dataset max year).
// 5. census_year: mandatory input, defaults to 2017 (census dataset recent year).
// 6. min_price/max_price: optional input, defaults to 300000 and 500000 respectively.
// 7. min_bed/max_bed: optional input, defaults to 1 and 10 respectively.
// 8. min_bath/max_bath: optional input, defaults to 1 and 10 respectively.
// 9. min_house_size/max_house_size: optional input, defaults to 2000 and 10000 sqft respectively.
//
// Business Logic: 
// It calculates the total crime count and crime rate per capita for the area, filters available properties 
// based on real estate criteria, and ranks them by the lowest crime rate per capita followed by the lowest price.
// When searching statewide, results are capped per city to showcase different locations and when a specific city is 
// selected, all its matching properties are shown. 
// Finally, it displays the top 50 safest and most affordable properties for the user to explore.
//
// Outputs: state, neighborhood_county, city, property_price, bed, bath, sqft, neighborhood_crime_count and safe_haven_rank. 
// Sorting: ascending order on safe_haven_rank.
//
// Example: http://localhost:8080/safe_haven_search?state=pennsylvania&city=philadelphia&min_year=2013&max_year=2014&census_year=2017&min_price=300000&max_price=500000&min_bed=2&max_bed=5&min_bath=2&max_bath=5&min_house_size=2000&max_house_size=4000
const safe_haven = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? toTitleCase(req.query.city) : null; //optional input, null means all cities
  const minYear = req.query.min_year ? Number(req.query.min_year) : 1980; //default to crime dataset min year
  const maxYear = req.query.max_year ? Number(req.query.max_year) : 2014; //default to crime dataset max year
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  const minPrice = req.query.min_price ? Number(req.query.min_price) : 300000; //default to realestate dataset min price
  const maxPrice = req.query.max_price ? Number(req.query.max_price) : 500000; //default to realestate dataset max price
  const minBed = req.query.min_bed ? Number(req.query.min_bed) : 1; //default to realestate dataset min bed
  const maxBed = req.query.max_bed ? Number(req.query.max_bed) : 10; //default to realestate dataset max bed
  const minBath = req.query.min_bath ? Number(req.query.min_bath) : 1; //default to realestate dataset min bath
  const maxBath = req.query.max_bath ? Number(req.query.max_bath) : 10; //default to realestate dataset max bath
  const minHouseSize = req.query.min_house_size ? Number(req.query.min_house_size) : 2000; //default to realestate dataset min house size
  const maxHouseSize = req.query.max_house_size ? Number(req.query.max_house_size) : 10000; //default to realestate dataset max house size

  connection.query(`
    WITH CityCrimeMetrics AS (
    --Calculate a safety baseline per city (fewer crimes = safer)
    SELECT
        state,
        city,
        SUM(COALESCE(incident, 0)) AS total_crimes
    FROM crime
    WHERE state = $1
        AND ($2::text IS NULL OR city = $2)
        AND year BETWEEN $3 AND  $4
    GROUP BY state,city
    ),
    CountyPopulation AS (
    -- Pre-aggregate total population per county
    SELECT
        state,
        county,
        SUM(totalpop) AS totalpop
    FROM census
    WHERE state = $1
      AND year = $5
    GROUP BY state, county
    ),
    NeighborhoodSafetyMetrics AS (
        --Use mapping to link cities to their county population, then normalize
        SELECT DISTINCT
            map.state_name,
            map.city,
            map.county_name,
            COALESCE(ctycrmmtrx.total_crimes, 0) AS raw_crime_count,
            -- Calculate crimes per capita using the census total population
            (COALESCE(ctycrmmtrx.total_crimes, 0)::float / NULLIF(cnss.totalpop, 0)) AS crimes_per_capita
        FROM mapping map
            JOIN CountyPopulation cnss ON map.state_name = cnss.state AND map.county_name = cnss.county
            JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND map.city = ctycrmmtrx.city
        WHERE map.state_name = $1
            AND ($2::text IS NULL OR map.city = $2)
    ),
    RankedListings AS (
    SELECT
        relest.real_estate_id,
        nbrsftymtrx.state_name AS state,
        nbrsftymtrx.county_name AS neighborhood_county,
        nbrsftymtrx.city,
        relest.zip_code AS zips,
        relest.price AS property_price,
        relest.bed,
        relest.bath,
        relest.house_size AS sqft,
        nbrsftymtrx.raw_crime_count AS neighborhood_crime_count,
        DENSE_RANK() OVER (ORDER BY nbrsftymtrx.crimes_per_capita ASC) AS safe_haven_rank,
        -- Checks if there is only 1 city across the whole result set without using DISTINCT
        CASE WHEN MIN(nbrsftymtrx.city) OVER () = MAX(nbrsftymtrx.city) OVER () THEN 1 ELSE 0 END AS is_single_city,
        -- Assigns row numbers per city
        ROW_NUMBER() OVER (PARTITION BY nbrsftymtrx.city ORDER BY relest.price ASC, relest.house_size DESC) AS city_row_num
    FROM realestate relest
        JOIN NeighborhoodSafetyMetrics nbrsftymtrx
          ON nbrsftymtrx.city = relest.city
          AND nbrsftymtrx.state_name = relest.state_name
    WHERE relest.state_name = $1
      AND ($2::text IS NULL OR relest.city = $2)
      AND relest.price BETWEEN $6 AND $7
      AND relest.bed BETWEEN $8 AND $9
      AND relest.bath BETWEEN $10 AND $11
	  AND relest.house_size BETWEEN $12 AND $13
    )
    SELECT
        real_estate_id,
        state,
        neighborhood_county,
        city,
        zips,
        property_price,
        bed,
        bath,
        sqft,
        neighborhood_crime_count,
        safe_haven_rank
    FROM RankedListings
    WHERE is_single_city = 1 OR city_row_num <= 2
    ORDER BY safe_haven_rank ASC, property_price ASC
    LIMIT 50
    `, [state, city, minYear, maxYear, censusYear, minPrice, maxPrice, minBed, maxBed, minBath, maxBath, minHouseSize, maxHouseSize], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });

}

//ROUTE 2: GET /crime_stats
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
// 3. min_year: optional input, defaults to 1980 (crime dataset min year).
// 4. max_year: optional input, defaults to 2014 (crime dataset max year).
// 5. census_year: mandatory input, defaults to 2017 (census dataset recent year).
//
// Business Logic: 
// It aggregates total crime counts at the city level and maps them against county level 
// census population to calculate crime rate per 1000 residents. Finally it returns a list 
// of counties, cities, total crime count, county population and calculated crime rates ordered 
// from the lowest to highest crime rate.
//
// Outputs: state, county, city, city_total_crimes, county_total_population, crimes_per_1k_residents.
// Sorting: ascending order on crimes_per_1k_residents.
//
// Example: http://localhost:8080/crime_stats?state=pennsylvania&city=philadelphia&min_year=2013&max_year=2014&census_year=2017
const crime_stats = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? toTitleCase(req.query.city) : null; //optional input, null means all cities
  const minYear = req.query.min_year ? Number(req.query.min_year) : 1980; //default to crime dataset min year
  const maxYear = req.query.max_year ? Number(req.query.max_year) : 2014; //default to crime dataset max year
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  connection.query(`
    WITH CityCrimeMetrics AS (
        --Calculate total crimes per state, city
        SELECT
            state,
            city,
            SUM(incident) AS total_crimes
        FROM crime
        WHERE state = $1
            AND ($2::text IS NULL OR city = $2)
            AND year BETWEEN $3 AND $4
        GROUP BY state, city
    ),
    LocationAggregatedStats AS (
        --Bridge crime to individual county using the mapping table
        SELECT
            map.state_name AS state,
            map.county_name AS county,
            map.city,
            COALESCE(ctycrmmtrx.total_crimes, 0) AS city_total_crimes,
            cnss.totalpop AS county_total_population, --its county level population
            --Calculate crime rate per 1000 residents
            ROUND((COALESCE(ctycrmmtrx.total_crimes, 0)::numeric / NULLIF(cnss.totalpop, 0)) * 1000, 2) AS crimes_per_1k_residents
        FROM mapping map
        INNER JOIN census cnss ON map.state_name = cnss.state AND map.county_name = cnss.county AND cnss.year = $5
        LEFT JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND map.city = ctycrmmtrx.city
        WHERE map.state_name = $1
            AND ($2::text IS NULL OR map.city = $2)
    )
    --Return distinct location stats
    SELECT DISTINCT
        state,
        county,
        city,
        city_total_crimes,
        county_total_population,
        crimes_per_1k_residents
    FROM LocationAggregatedStats
    ORDER BY crimes_per_1k_residents ASC
    `, [state, city, minYear, maxYear, censusYear], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 3: GET /crime_seasonality
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'Pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
// 3. minyear: optional input, defaults to 1980 (crime dataset min year).
// 4. maxyear: optional input, defaults to 2014 (crime dataset max year).
//
// Business Logic: 
// It groups incidents by state, city, month and categorizes them:
// 1. Violent Crimes: Crimetype contains 'murder'
// 2. Non-Violent Crimes: Crimetype contains 'negligence'
//
// Outputs: state, city, month, violent_crimes, non_violent_crimes, total_monthly_crimes.
// Sorting: Chronologically from January to December.
//
// Example: http://localhost:8080/crime_seasonality?state=pennsylvania&city=philadelphia&min_year=2013&max_year=2014
const crime_seasonality = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? toTitleCase(req.query.city) : null; //optional input, null means all cities
  const minYear = req.query.min_year ? Number(req.query.min_year) : 1980; //default to crime dataset min year
  const maxYear = req.query.max_year ? Number(req.query.max_year) : 2014; //default to crime dataset max year

  connection.query(`
    SELECT
        state,
        city,
        month,
        --If crime type is murder, it's categorized as violent
        SUM(CASE WHEN LOWER(crimetype) LIKE '%murder%' THEN incident ELSE 0 END) AS violent_crimes,
        --If crime is due to negligence, it's categorized as non-violent
        SUM(CASE WHEN LOWER(crimetype) LIKE '%negligence%' THEN incident ELSE 0 END) AS non_violent_crimes,
        SUM(incident) AS total_monthly_crimes
    FROM crime
    WHERE state = $1
          AND ($2::text IS NULL OR city = $2)
          AND year BETWEEN $3 AND $4
    GROUP BY state, city, month
    ORDER BY state, city, CASE
                            WHEN month = 'January' THEN 1 WHEN month = 'February' THEN 2
                            WHEN month = 'March' THEN 3 WHEN month = 'April' THEN 4
                            WHEN month = 'May' THEN 5 WHEN month = 'June' THEN 6
                            WHEN month = 'July' THEN 7 WHEN month = 'August' THEN 8
                            WHEN month = 'September' THEN 9 WHEN month = 'October' THEN 10
                            WHEN month = 'November' THEN 11 WHEN month = 'December' THEN 12
                          END
    `, [state, city, minYear, maxYear], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

//ROUTE 4: GET /bang_for_buck
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
// 3. min_year: optional input, defaults to 1980 (crime dataset min year).
// 4. max_year: optional input, defaults to 2014 (crime dataset max year).
// 5. census_year: mandatory input, defaults to 2017 (census dataset recent year).
// 6. min_price/max_price: optional input, defaults to 300000 and 50000000 respectively.
//
// Business Logic: 
// Calculates a value optimization score for cities by blending property data with public safety 
// records to find the best return on investment. It normalizes housing prices, per-capita crime rates, 
// house sizes, and land acreage across the dataset into a single 0–100 score. The results are 
// filtered by your budget and ranked so that the safest, most affordable, and most spacious locations 
// appear right at the top.
//
// Outputs: state, city, avg_property_price, avg_house_size, avg_lot_acreage, city_crime_rate, price_per_sqft, bang_for_buck_score
// Sorting: descending on bang_for_buck_score.
//
// Example: http://localhost:8080/bang_for_buck?state=pennsylvania&city=philadelphia&min_year=2013&max_year=2014&census_year=2017&min_price=300000&max_price=500000
const bang_for_buck = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? toTitleCase(req.query.city) : null; //optional input, null means all cities
  const minYear = req.query.min_year ? Number(req.query.min_year) : 1980; //default to crime dataset min year
  const maxYear = req.query.max_year ? Number(req.query.max_year) : 2014; //default to crime dataset max year
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  const minPrice = req.query.min_price ? Number(req.query.min_price) : 300000; //default to realestate dataset min price
  const maxPrice = req.query.max_price ? Number(req.query.max_price) : 50000000; //default to realestate dataset max price

  connection.query(`
    WITH CityCrimeMetrics AS (
        SELECT
            state,
            city,
            SUM(incident) AS total_crimes
        FROM crime
        WHERE state = $1
            AND ($2::text IS NULL OR city = $2)
            AND year BETWEEN $3 AND $4
        GROUP BY state, city
    ),
    -- Pre-aggregate population
    CityPopulation AS (
        SELECT
            state,
            county,
            SUM(totalpop) AS totalpop
        FROM census
        WHERE year = $5
          AND state = $1
        GROUP BY state, county
    ),
    -- Aggregate real estate upfront by state & city
    RealEstateAgg AS (
        SELECT
            state_name,
            city,
            AVG(price) AS avg_price,
            COALESCE(AVG(acre_lot), 0) AS avg_acres,
            COALESCE(AVG(house_size), 0) AS avg_sqft
        FROM realestate
        WHERE state_name = $1
        GROUP BY state_name, city
    ),
    CityMetrics AS (
        SELECT
            map.state_name AS state,
            map.city,
            relest.avg_price,
            relest.avg_acres,
            relest.avg_sqft,
            COALESCE(MAX(ctycrmmtrx.total_crimes), 0) AS raw_crime,
            (COALESCE(MAX(ctycrmmtrx.total_crimes), 0)::float / NULLIF(MAX(cnss.totalpop), 0)) AS crimes_per_capita
        FROM mapping map
            -- Join pre-aggregated real estate instead of raw table
            INNER JOIN RealEstateAgg relest ON relest.state_name = map.state_name AND relest.city = map.city
            INNER JOIN CityPopulation cnss ON cnss.state = map.state_name AND cnss.county = map.county_name
            LEFT JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND ctycrmmtrx.city = map.city
        WHERE map.state_name = $1
        GROUP BY map.state_name, map.city, relest.avg_price, relest.avg_acres, relest.avg_sqft
    ),
    NormalizedBounds AS (
        SELECT
            state,
            city,
            avg_price,
            avg_sqft,
            avg_acres,
            crimes_per_capita,
            MIN(avg_price) OVER () AS min_price,
            MAX(avg_price) OVER () AS max_price,
            MIN(avg_sqft) OVER () AS min_sqft,
            MAX(avg_sqft) OVER () AS max_sqft,
            MIN(avg_acres) OVER () AS min_acres,
            MAX(avg_acres) OVER () AS max_acres,
            MIN(crimes_per_capita) OVER () AS min_crime,
            MAX(crimes_per_capita) OVER () AS max_crime
        FROM CityMetrics
        WHERE avg_sqft > 0 AND avg_acres > 0
    )
    SELECT
        state,
        city,
        ROUND(avg_price::numeric, 2) AS avg_property_price,
        ROUND(avg_sqft::numeric, 2) AS avg_house_size,
        ROUND(avg_acres::numeric, 3) AS avg_lot_acreage,
        ROUND(crimes_per_capita::numeric, 5) AS city_crime_rate,
        ROUND((avg_price / NULLIF(avg_sqft, 0))::numeric, 2) AS price_per_sqft,
        ROUND(
            (
                -- 1. Affordability Index (40%)
                (1.0 - (avg_price - min_price) / NULLIF(max_price - min_price, 0)) * 0.40 +
                -- 2. Safety Index (40%)
                (1.0 - (crimes_per_capita - min_crime) / NULLIF(max_crime - min_crime, 0)) * 0.40 +
                -- 3. House size Index (10%)
                ((avg_sqft - min_sqft) / NULLIF(max_sqft - min_sqft, 0)) * 0.10 +
                -- 4. Lot size Index (10%)
                ((avg_acres - min_acres) / NULLIF(max_acres - min_acres, 0)) * 0.10
            )::numeric * 100, 2
        ) AS bang_for_buck_score
    FROM NormalizedBounds
    WHERE avg_price BETWEEN $6 AND $7
    ORDER BY bang_for_buck_score DESC
    `, [state, city, minYear, maxYear, censusYear, minPrice, maxPrice], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 5: GET /neighborhood_recommendations
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'Pennsylvania' if not passed from client.
// 2. city: mandatory input, defaults to 'Philadelphia' if not passed from client.
// 3. census_year: mandatory input, defaults to 2017 (census dataset recent year).
//
// Business Logic: 
// A neighborhood similarity recommendations, finding related neighborhoods in a statistical sense
// to allow the user to have multiple similar options. 
//
// Outputs: state, city, neighborhood_county, poverty, income, unemployment, score
// Sorting: ascending on score.
//
// Example: http://localhost:8080/neighborhood_recommendations?state=pennsylvania&city=philadelphia&census_year=2017
const neighborhood_recommendations = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? toTitleCase(req.query.city) : 'philadelphia'; //mandatory input with deafult as Philadelphia
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  connection.query(`
    WITH TargetMetrics AS (
    -- Profile user's selected city
    SELECT DISTINCT
        AVG(cnss.poverty) AS poverty,
        AVG(cnss.income) AS income,
        AVG(cnss.unemployment) AS unemployment
    FROM mapping map
        INNER JOIN census cnss ON cnss.state = map.state_name AND cnss.county = map.county_name
    WHERE cnss.state = $1
        AND map.city = $2
        AND cnss.year = $3
    ),
    CountyMetrics AS (
    SELECT
        state,
        county,
        AVG(poverty) AS poverty,
        AVG(income) AS income,
        AVG(unemployment) AS unemployment
    FROM census
    WHERE state = $1
        AND year = $3
    GROUP BY state, county
    ),
    DistinctCountyRecommendations AS (
        SELECT DISTINCT ON (map.county_name)
        map.state_name AS state,
        map.city,
        map.county_name AS neighborhood_county,
        cnss.poverty,
        cnss.income,
        cnss.unemployment,
        -- Statistical Distance Formula: Square Root of the sum of squared differences
                                   ROUND(SQRT(
            POWER(cnss.poverty - trgtmtrx.poverty, 2) +
            POWER((cnss.income - trgtmtrx.income) / 1000.0, 2) + -- Scale income to avoid skewing distance
            POWER(cnss.unemployment - trgtmtrx.unemployment, 2)
        )::numeric, 2) AS statistical_difference_score
    FROM mapping map
        INNER JOIN CountyMetrics cnss ON cnss.state = map.state_name AND cnss.county = map.county_name
        CROSS JOIN TargetMetrics trgtmtrx --TargetMetrics CTE returns one record
    WHERE map.state_name = $1 --search only in same state
        AND map.city != $2 -- exclude the target city itself
    ORDER BY map.county_name, map.city ASC
    )
   SELECT *
   FROM DistinctCountyRecommendations
   ORDER BY statistical_difference_score ASC
   LIMIT 5
    `, [state, city, censusYear], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 6: GET /city_leaderboard
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'Pennsylvania' if not passed from client.
// 2. census_year: mandatory input, defaults to 2017 (census dataset recent year).
// 3. target_income: optional input, defaults to null (if passed, ranks cities closest to this income).
//
// Business Logic: 
// Compiles a state-level city leaderboard ranking the most affordable, most diverse, and best-matched 
// income band cities. If target_income is provided, the income rank highlights cities closest to the user's tier.
//
// Outputs: state, city, avg_home_price, diversity_score, local_median_income, affordability_rank, diversity_rank, and income_band_match_rank.
// Sorting: ascending on income_band_match_rank and affordability_rank.
//
// Example: http://localhost:8080/city_leaderboard?state=pennsylvania&census_year=2017&target_income=200000
const city_leaderboard = async function (req, res) {

  const state = req.query.state ? toTitleCase(req.query.state) : 'Pennsylvania'; //mandatory input with deafult as Pennsylvania
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year
  const rawTargetIncome = req.query.target_income;
  const targetIncome = rawTargetIncome === undefined || rawTargetIncome === null || rawTargetIncome === ''
    ? 300000
    : Number(rawTargetIncome); //optional input, default to null if not passed.

  connection.query(`
    WITH CityLeaderboardMetrics AS (
    SELECT
        map.state_name AS state,
        map.city,
        AVG(relest.price) AS avg_home_price,
        --Diversity index based on racial demographic details
        AVG(cnss.white + cnss.black + cnss.asian + cnss.hispanic) AS diversity_index,
        AVG(cnss.income) AS median_household_income
    FROM mapping map
        INNER JOIN realestate relest ON map.state_name = relest.state_name AND map.city = relest.city
        INNER JOIN census cnss ON map.state_name = cnss.state AND map.county_name = cnss.county AND cnss.year = $2
    WHERE map.state_name = $1
    GROUP BY map.state_name, map.city
    )
    SELECT
        state,
        city,
        ROUND(avg_home_price::numeric, 2) AS avg_home_price,
        ROUND(diversity_index::numeric, 2) AS diversity_score,
        ROUND(median_household_income::numeric, 2) AS local_median_income,
        --Category1: Most Affordable (Lower price = higher rank)
        DENSE_RANK() OVER (ORDER BY avg_home_price ASC) AS affordability_rank,
        --Category2: Most Diverse
        DENSE_RANK() OVER (ORDER BY diversity_index DESC) AS diversity_rank,
        --Category3: Perfect Fit for User Income Band (Lowest absolute variance wins)
        DENSE_RANK() OVER (
            ORDER BY 
            CASE
              WHEN $3::numeric IS NOT NULL THEN ABS(median_household_income - $3)
              ELSE median_household_income
            END ASC
        ) AS income_band_match_rank
    FROM CityLeaderboardMetrics
    ORDER BY income_band_match_rank ASC, affordability_rank ASC
    LIMIT 50
    `, [state, censusYear, targetIncome], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 7: GET /census_stats
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'Pennsylvania' if not passed from client.
// 2. county: optional input, defaults to null (means all counties) if not passed from client.
// 3. census_year: mandatory input, defaults to 2017 (census dataset recent year)
//
// Business Logic:
// It aggregates census demographic data at the county level including total population,
// average income, poverty rate, unemployment rate and racial composition percentages.
//
// Outputs: state, county, total_population, avg_median_income, avg_poverty_pct, avg_unemployment_pct,
// avg_white_pct, avg_black_pct, avg_hispanic_pct, avg_asian_pct.
// Sorting: descending order on total_population.
//
// Example: http://localhost:8080/census_stats?state=florida&census_year=2017
const census_stats = async function (req, res) {

  const state = req.query.state ? req.query.state.toLowerCase() : 'pennsylvania'; //mandatory input with deafult as Pennsylvania
  const county = req.query.county ? req.query.county.toLowerCase() : null; //optional input, null means all counties
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  connection.query(`
    SELECT
        cnss.state,
        cnss.county,
        SUM(cnss.totalpop) AS total_population,
        ROUND(AVG(cnss.income)::numeric, 2) AS avg_median_income,
        ROUND(AVG(cnss.poverty)::numeric, 2) AS avg_poverty_pct,
        ROUND(AVG(cnss.unemployment)::numeric, 2) AS avg_unemployment_pct,
        ROUND(AVG(cnss.white)::numeric, 2) AS avg_white_pct,
        ROUND(AVG(cnss.black)::numeric, 2) AS avg_black_pct,
        ROUND(AVG(cnss.hispanic)::numeric, 2) AS avg_hispanic_pct,
        ROUND(AVG(cnss.asian)::numeric, 2) AS avg_asian_pct
    FROM census cnss
    WHERE LOWER(cnss.state) = $1
        AND cnss.year = $2
        AND ($3::text IS NULL OR LOWER(cnss.county) = LOWER($3))
    GROUP BY cnss.state, cnss.county
    ORDER BY total_population DESC
    `, [state, censusYear, county], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 8: GET /property_details
// Takes the following query parameters:
// 1. real_estate_id: mandatory input. Responds with {} if absent or non-numeric.
//
// Business Logic:
// Returns the property details for a specific property listing, keyed on real_estate_id.
// Used by the property details popup feature.
//
// Outputs: real_estate_id, status, price, bed, bath, sqft, acre_lot, prev_sold_date, city, state, zip_code, county.
// Response: a single object (not an array), since real_estate_id is unique per listing.
//
// Example: http://localhost:8080/property_details?real_estate_id=1
const property_details = async function (req, res) {

  const realEstateId = Number(req.query.real_estate_id); //mandatory input, no default

  // Previously this defaulted to 1, so a caller that forgot the parameter got
  // listing #1 back and had no way to tell it apart from a real answer. An
  // absent or non-numeric id is a caller bug, not a request for row 1.
  if (!Number.isFinite(realEstateId)) {
    return res.json({});
  }

  connection.query(`
    SELECT
        relest.real_estate_id,
        relest.status,
        relest.price,
        relest.bed,
        relest.bath,
        relest.house_size AS sqft,
        relest.acre_lot,
        relest.prev_sold_date,
        relest.city,
        relest.state_name AS state,
        relest.zip_code,
        map.county_name AS county
    FROM realestate relest
    LEFT JOIN (
        SELECT DISTINCT city, state_name, county_name
        FROM mapping
    ) map
    ON relest.city = map.city
    AND relest.state_name = map.state_name
    WHERE relest.real_estate_id = $1
    `, [realEstateId], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json({});
    } else {
      res.json(data.rows[0]);
    }
  });
}

// Route 9: GET /county_market_profile
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. census_year: mandatory input, defaults to 2017 (census dataset recent year).
//
// Business Logic:
// Aggregates real estate listing statistics at the county level, then joins these against census demographic data at the county level. 
// Returns a combined county level view of
// demographic profile along realestate market activity.
//
// Outputs: state, county, median_income, poverty_pct, unemployment_pct, white_pct, black_pct,
// hispanic_pct, asian_pct, total_listings, avg_listing_price, min_listing_price, max_listing_price,
// avg_house_size, avg_price_per_sqft.
// Sorting: descending order on avg_listing_price.
//
// Example: http://localhost:8080/county_market_profile?state=pennsylvania&census_year=2017
const county_market_profile = async function (req, res) {

  const state = req.query.state ? req.query.state.toLowerCase() : 'pennsylvania'; //mandatory input with deafult as Pennsylvania
  const censusYear = req.query.census_year ? Number(req.query.census_year) : 2017; //default to census dataset recent year

  connection.query(`
    WITH CountyRealEstateStats AS (
        --real estate metrics at county level before joining the demographics
        SELECT
            relest.state_name AS state,
            map.county_name AS county,
            COUNT(relest.*) AS total_listings,
            ROUND(AVG(relest.price)::numeric, 2) AS avg_listing_price,
            MIN(relest.price) AS min_listing_price,
            MAX(relest.price) AS max_listing_price,
            ROUND(AVG(relest.house_size)::numeric, 2) AS avg_house_size,
            ROUND(AVG(relest.price / NULLIF(relest.house_size, 0))::numeric, 2) AS avg_price_per_sqft
        FROM realestate relest
        INNER JOIN (
            --To prevent row multiplication from multiple zips per city
            SELECT DISTINCT city, state_name, county_name
            FROM mapping
        ) map
        ON LOWER(relest.city) = LOWER(map.city)
        AND LOWER(relest.state_name) = LOWER(map.state_name)
        WHERE LOWER(relest.state_name) = $1
        GROUP BY relest.state_name, map.county_name
    )
    SELECT
        cnss.state,
        cnss.county,
        cnss.income AS median_income,
        cnss.poverty AS poverty_pct,
        cnss.unemployment AS unemployment_pct,
        cnss.white AS white_pct,
        cnss.black AS black_pct,
        cnss.hispanic AS hispanic_pct,
        cnss.asian AS asian_pct,
        COALESCE(ctyrels.total_listings, 0) AS total_listings,
        ctyrels.avg_listing_price,
        ctyrels.min_listing_price,
        ctyrels.max_listing_price,
        ctyrels.avg_house_size,
        ctyrels.avg_price_per_sqft
    FROM census cnss
    LEFT JOIN CountyRealEstateStats ctyrels
        ON LOWER(cnss.state) = LOWER(ctyrels.state)
        AND LOWER(cnss.county) = LOWER(ctyrels.county)
    WHERE LOWER(cnss.state) = $1
        AND cnss.year = $2
    ORDER BY ctyrels.avg_listing_price DESC
    `, [state, censusYear], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 10: GET /crime_trend
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
//
// Business Logic:
// Aggregates total, violent and non-violent crime counts per year per city into an annual
// baseline. Compares each year against the prior year via LAG so callers can see whether a
// location's safety is improving or deteriorating over time.
//
// Outputs: state, city, year, total_incidents, violent_incidents, non_violent_incidents,
// prev_year_incidents, yoy_change.
// Sorting: ascending on state, city, year (chronological per city).
//
// Example: http://localhost:8080/crime_trend?state=pennsylvania&city=philadelphia
const crime_trend = async function (req, res) {

  const state = req.query.state ? req.query.state.toLowerCase() : 'pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? req.query.city.toLowerCase() : null; //optional input, null means all cities

  connection.query(`
    SELECT
        state,
        city,
        year,
        total_incidents,
        violent_incidents,
        non_violent_incidents,
        prev_year_incidents,
        yoy_change
    FROM mv_crime_trend
    WHERE LOWER(state) = $1
        AND ($2::text IS NULL OR LOWER(city) = LOWER($2))
    ORDER BY state, city, year
    `, [state, city], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

// Route 11: GET /property_search
// Takes the following query parameters:
// 1. state: mandatory input, defaults to 'pennsylvania' if not passed from client.
// 2. city: optional input, defaults to null (means all cities) if not passed from client.
// 3. min_price/max_price: optional input, defaults to 300000 and 50000000 respectively.
// 4. min_bed: optional input, defaults to 1.
// 5. min_bath: optional input, defaults to 1.
// 6. sort_by: optional input, one of 'price', 'bed', 'bath', 'sqft'. Defaults to 'price'.
// 7. sort_dir: optional input, one of 'asc', 'desc'. Defaults to 'asc'.
//
// Business Logic:
// Returns a filtered and sorted list of properties, for the basic search/browsing experience
// before any safety ranking is applied. sort_by/sort_dir are validated against an allowlist
// in JS (rather than interpolated directly) since column/direction names can't be parameterized.
//
// Outputs: real_estate_id, status, price, bed, bath, sqft, acre_lot, city, state, zip_code, county.
// Sorting: user-defined via sort_by/sort_dir, defaults to price ascending.
//
// Example: http://localhost:8080/property_search?state=pennsylvania&city=philadelphia&min_price=200000&max_price=600000&min_bed=2&min_bath=1&sort_by=sqft&sort_dir=desc
const SORT_COLUMNS = {
  price: 'relest.price',
  bed: 'relest.bed',
  bath: 'relest.bath',
  sqft: 'relest.house_size',
};

const property_search = async function (req, res) {

  const state = req.query.state ? req.query.state.toLowerCase() : 'pennsylvania'; //mandatory input with deafult as Pennsylvania
  const city = req.query.city ? req.query.city.toLowerCase() : null; //optional input, null means all cities
  const minPrice = req.query.min_price ? Number(req.query.min_price) : 300000; //default to realestate dataset min price
  const maxPrice = req.query.max_price ? Number(req.query.max_price) : 50000000; //default to realestate dataset max price
  const minBed = req.query.min_bed ? Number(req.query.min_bed) : 1; //default to realestate dataset min bed
  const minBath = req.query.min_bath ? Number(req.query.min_bath) : 1; //default to realestate dataset min bath

  const sortColumn = SORT_COLUMNS[req.query.sort_by] || SORT_COLUMNS.price; //allowlisted, defaults to price
  const sortDir = req.query.sort_dir && req.query.sort_dir.toLowerCase() === 'desc' ? 'DESC' : 'ASC'; //allowlisted, defaults to ASC

  connection.query(`
    SELECT
        relest.real_estate_id,
        relest.status,
        relest.price,
        relest.bed,
        relest.bath,
        relest.house_size AS sqft,
        relest.acre_lot,
        relest.city,
        relest.state_name AS state,
        relest.zip_code,
        map.county_name AS county
    FROM realestate relest
    LEFT JOIN (
        --To prevent row multiplication from multiple zips per city
        SELECT DISTINCT city, state_name, county_name
        FROM mapping
    ) map
    ON relest.city = map.city
    AND relest.state_name = map.state_name
    WHERE LOWER(relest.state_name) = $1
        AND ($2::text IS NULL OR LOWER(relest.city) = LOWER($2))
        AND relest.price BETWEEN $3 AND $4
        AND relest.bed >= $5
        AND relest.bath >= $6
    ORDER BY ${sortColumn} ${sortDir}
    LIMIT 100
    `, [state, city, minPrice, maxPrice, minBed, minBath], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

const city_county_lookup = async function (req, res) {
  const state = req.query.state ? req.query.state.toLowerCase() : 'pennsylvania';
  const city = req.query.city ? req.query.city.toLowerCase() : 'philadelphia';

  connection.query(`
    SELECT DISTINCT county_name
    FROM mapping
    WHERE LOWER(state_name) = $1
      AND LOWER(city) = $2
  `, [state, city], (err, data) => {
    if (err) {
      console.log(err);
      res.json({});
    } else if (data.rows.length == 0) {
      res.json([]);
    } else {
      res.json(data.rows);
    }
  });
}

module.exports = {
  safe_haven,
  crime_stats,
  crime_seasonality,
  bang_for_buck,
  neighborhood_recommendations,
  city_leaderboard,
  census_stats,
  property_details,
  property_search,
  county_market_profile,
  crime_trend,
  city_county_lookup
}