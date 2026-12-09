-----------------------------------------------Search Functionality-----------------------------------------------
--1. Safe Haven Ranking Engine is focusing on using a budget, the bed/bath and square footage of properties to then rank the safest neighborhoods.
WITH CityCrimeMetrics AS (
    --Calculate a safety baseline per city (fewer crimes = safer)
    SELECT
        state,
        city,
        SUM(COALESCE(incident, 0)) AS total_crimes
    FROM crime
    WHERE LOWER(state) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(city) = LOWER('Philadelphia') --city name: optional user input
    GROUP BY state,city
),
NeighborhoodSafetyMetrics AS (
    --Use mapping to link cities to their county population, then normalize
    SELECT DISTINCT
        map.state_name,
        map.city,
        map.county_name,
        map.zips,
        COALESCE(ctycrmmtrx.total_crimes, 0) AS raw_crime_count,
        -- Calculate crimes per capita using the census total population
        (COALESCE(ctycrmmtrx.total_crimes, 0)::float / NULLIF(cnss.totalpop, 0)) AS crimes_per_capita
    FROM mapping map
        INNER JOIN census cnss ON map.state_name = cnss.state AND map.county_name = cnss.county
        LEFT JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND map.city = ctycrmmtrx.city
    WHERE LOWER(map.state_name) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(map.city) = LOWER('Philadelphia') --city name: optional user input
),
FilteredRealEstate AS (
    SELECT
        state_name,
        city,
        zip_code,
        price,
        bed,
        bath,
        house_size,
        status
    FROM realestate
    WHERE price BETWEEN 500000 AND 1000000 --budget: optional user input
    AND bed BETWEEN 2 AND 5 --bed: optional user input
    AND bath BETWEEN 1 AND 5 --bath: optional user input
    AND house_size BETWEEN 1500 AND 8000 --house size: optional user input
    AND LOWER(state_name) = LOWER('Pennsylvania') --state name: mandatory user input
    AND LOWER(city) = LOWER('Philadelphia') --city name: optional user input
)
SELECT DISTINCT
    nbrsftymtrx.state_name AS state,
    nbrsftymtrx.county_name AS neighborhood_county,
    nbrsftymtrx.city,
    nbrsftymtrx.zips,
    relest.price AS property_price,
    relest.bed,
    relest.bath,
    relest.house_size AS sqft,
    nbrsftymtrx.raw_crime_count AS neighborhood_crime_count,
    -- Rank by the lowest crime rate per capita first, breaking ties with the lowest price
    DENSE_RANK() OVER (ORDER BY nbrsftymtrx.crimes_per_capita ASC, relest.price ASC) AS safe_haven_rank
FROM FilteredRealEstate relest
    INNER JOIN NeighborhoodSafetyMetrics nbrsftymtrx ON nbrsftymtrx.state_name = relest.state_name AND nbrsftymtrx.city = relest.city AND nbrsftymtrx.zips = relest.zip_code::text
ORDER BY safe_haven_rank ASC
LIMIT 50; --50 choices would be enough for user to explore

-----------------------------------------------Crime Stats By Location-----------------------------------------------
--2. Users will be able to see aggregated crime data by location. Users will be able to identify aggregated crime stats for a specific city, state, zip code.
WITH CityCrimeMetrics AS (
    --Calculate total crimes per city/state
    SELECT
        state,
        city,
        SUM(incident) AS total_crimes
    FROM crime
    WHERE LOWER(state) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(city) = LOWER('Philadelphia') --city name: optional user input
    GROUP BY state, city
),
LocationAggregatedStats AS (
    --Bridge crime to individual ZIP codes using the mapping table
    SELECT DISTINCT
        map.state_name AS state,
        map.county_name AS county,
        map.city,
        COALESCE(ctycrmmtrx.total_crimes, 0) AS city_total_crimes,
        cnss.totalpop AS county_total_population, --its county level population
        --Calculate crime rate per 1000 residents
        ROUND((COALESCE(ctycrmmtrx.total_crimes, 0)::numeric / NULLIF(cnss.totalpop, 0)) * 1000, 2) AS crimes_per_1k_residents
    FROM mapping map
    INNER JOIN census cnss ON map.state_name = cnss.state AND map.county_name = cnss.county AND cnss.year = '2017' --census year: mandatory input
    LEFT JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND map.city = ctycrmmtrx.city
    WHERE LOWER(map.state_name) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(map.city) = LOWER('Philadelphia') --city name: optional user input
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
ORDER BY crimes_per_1k_residents ASC;

-----------------------------------------------Analytics Functionality-----------------------------------------------
--3 A view into Crime Seasonality which provides insight into seasonal patterns of violent and non-violent crimes. 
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
WHERE LOWER(state) = LOWER('Pennsylvania') --state name: mandatory user input
      AND LOWER(city) = LOWER('Philadelphia') --city name: optional user input
GROUP BY state, city, month
ORDER BY state, city, CASE
                        WHEN month = 'January' THEN 1 WHEN month = 'February' THEN 2
                        WHEN month = 'March' THEN 3 WHEN month = 'April' THEN 4
                        WHEN month = 'May' THEN 5 WHEN month = 'June' THEN 6
                        WHEN month = 'July' THEN 7 WHEN month = 'August' THEN 8
                        WHEN month = 'September' THEN 9 WHEN month = 'October' THEN 10
                        WHEN month = 'November' THEN 11 WHEN month = 'December' THEN 12
                      END;
					  
--4 Insights into home property values and crime dependencies. Focusing on affordability or value realization of the property, city, and other characteristics to identify the “best bang for your buck”. 
WITH CityCrimeMetrics AS (
    SELECT
        state,
        city,
        SUM(incident) AS total_crimes
    FROM crime
    WHERE LOWER(state) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(city) = LOWER('Philadelphia') --city name: optional user input
    GROUP BY state, city
),
CityMetrics AS (
    SELECT DISTINCT
        map.state_name AS state,
        map.city,
        AVG(relest.price) AS avg_price,
        COALESCE(AVG(relest.house_size),0) AS avg_sqft,
        COALESCE(ctycrmmtrx.total_crimes, 0) AS raw_crime,
        (COALESCE(ctycrmmtrx.total_crimes, 0)::float / NULLIF(cnss.totalpop, 0)) AS crimes_per_capita
    FROM mapping map
        INNER JOIN realestate relest ON relest.state_name = map.state_name AND relest.city = map.city --AND relest.zip_code::text = map.zips
        INNER JOIN census cnss ON cnss.state = map.state_name AND cnss.county = map.county_name and cnss.year = '2017' ----census year: mandatory input
        LEFT JOIN CityCrimeMetrics ctycrmmtrx ON map.state_name = ctycrmmtrx.state AND ctycrmmtrx.city = map.city
    WHERE LOWER(map.state_name) = LOWER('Pennsylvania') --state name: mandatory user input
    GROUP BY map.state_name, map.city, cnss.totalpop, ctycrmmtrx.total_crimes
)
SELECT
    state,
    city,
    ROUND(avg_price::numeric, 2) AS avg_property_price,
    ROUND(avg_sqft::numeric, 2) AS avg_house_size,
    ROUND((avg_price / NULLIF(avg_sqft, 0))::numeric, 2) AS price_per_sqft,
    -- Higher score = Better value realization
    ROUND((avg_sqft / (avg_price * (crimes_per_capita + 1)) * 100000)::numeric, 2) AS bang_for_buck_score
FROM CityMetrics
WHERE avg_price BETWEEN 500000 AND 1000000 --Budget: optional user input
    AND avg_sqft > 0 --filter out records with 0 as average square feet
ORDER BY bang_for_buck_score DESC;

--5 A neighborhood similarity recommendations, finding related neighborhoods in a statistical sense to allow the user to have multiple similar options. 
WITH TargetMetrics AS (
    -- Profile user's selected city
    SELECT DISTINCT
        cnss.state,
        map.city,
        cnss.poverty,
        cnss.income,
        cnss.unemployment
    FROM mapping map
        INNER JOIN census cnss ON cnss.state = map.state_name AND cnss.county = map.county_name and cnss.year = '2017' --mandatory input
    WHERE LOWER(cnss.state) = LOWER('Pennsylvania') --state name: mandatory user input
        AND LOWER(map.city) = LOWER('Philadelphia') --city name: mandatory user input
    LIMIT 1
)
SELECT DISTINCT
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
    INNER JOIN census cnss ON cnss.state = map.state_name AND cnss.county = map.county_name
    CROSS JOIN TargetMetrics trgtmtrx
WHERE LOWER(map.state_name) = LOWER(trgtmtrx.state) --search only in same state
    AND LOWER(map.city) != LOWER(trgtmtrx.city) -- Exclude the target city itself
ORDER BY statistical_difference_score ASC
LIMIT 5; --to show only top 5 similar neighborhoods

--6 Lastly, a city leaderboard of ranking the most affordable, most diverse, and for the user income band.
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
        INNER JOIN census cnss ON map.state_name = cnss.state AND map.county_name = cnss.county AND cnss.year = '2017' --mandatory input
    WHERE LOWER(map.state_name) = LOWER('Pennsylvania') --state name: mandatory user input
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
    DENSE_RANK() OVER (ORDER BY median_household_income ASC) AS income_band_match_rank
FROM CityLeaderboardMetrics
ORDER BY income_band_match_rank ASC, affordability_rank ASC;

--Description 7: Takes a state (mandatory) and county (optional) as user inputs. It aggregates census demographic data at the county level including total population, average income, poverty rate, unemployment rate and racial composition percentages.
--Query 7: Non-complex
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
WHERE LOWER(cnss.state) = LOWER('Florida')     --state name: mandatory user input
    AND cnss.year = 2017                       --census year: mandatory (user) input
    --AND LOWER(cnss.county) = LOWER('Philadelphia') --county name: optional user input
GROUP BY cnss.state, cnss.county
--ORDER BY total_population DESC;  -- can order by a certain column (optional user option)

--Description 8: Returns the property details for a specific property listing that will use the real_estate_id entered from frontend as the identifier. This query will be used in our property details popup feature.
--Query 8: Non-complex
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
WHERE relest.real_estate_id = 1;


--Description 9: Takes a state (mandatory) as user input and census year (mandatory) as user input with default logic. It first aggregates real estate listing statistics at the county level, then joins these against census demographic data at the county level. Then, it returns a combined county level view of demographic profile alongside real estate market activity, ordered from highest to lowest average listing price.
--Query 9: Complex
WITH CountyRealEstateStats AS (
    --real estate metrics at county level before joining the demographics
    SELECT
        relest.state_name                                                   AS state,
        map.county_name                                                     AS county,
        COUNT(relest.*)                                                     AS total_listings,
        ROUND(AVG(relest.price)::numeric, 2)                                AS avg_listing_price,
        MIN(relest.price)                                                   AS min_listing_price,
        MAX(relest.price)                                                   AS max_listing_price,
        ROUND(AVG(relest.house_size)::numeric, 2)                           AS avg_house_size,
        ROUND(AVG(relest.price / NULLIF(relest.house_size, 0))::numeric, 2) AS avg_price_per_sqft
    FROM realestate relest
    INNER JOIN (
        --To prevent row multiplication from multiple zips per city
        SELECT DISTINCT city, state_name, county_name
        FROM mapping
    ) map
        ON LOWER(relest.city) = LOWER(map.city)
        AND LOWER(relest.state_name) = LOWER(map.state_name)
    WHERE LOWER(relest.state_name) = LOWER('Pennsylvania') --state name: mandatory user input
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
WHERE LOWER(cnss.state) = LOWER('Pennsylvania') --state name: mandatory user input
    AND cnss.year = 2017        --census year: mandatory input (with default configed somewhere)
ORDER BY ctyrels.avg_listing_price DESC;


--Description 10: Takes a state (mandatory) and city (optional) as user inputs. Aggregate total, violent and non-violent crime counts per year per city into an annual baseline. Compares each year against the prior year, then it returns a chronological crime trend per city allowing users to assess whether a location's safety is improving or deteriorating over time.
--Query 10: Complex
WITH AnnualCrimeVolume AS (
    --Aggregate crime counts per city per year, then split by violent and non-violent type
    SELECT
        c.state,
        c.city,
        c.year,
        SUM(COALESCE(c.incident, 0)) AS total_incidents,
        SUM(CASE WHEN LOWER(c.crimetype) LIKE '%murder%'
            THEN COALESCE(c.incident, 0) ELSE 0 END) AS violent_incidents,
        SUM(CASE WHEN LOWER(c.crimetype) LIKE '%negligence%'
            THEN COALESCE(c.incident, 0) ELSE 0 END) AS non_violent_incidents
    FROM crime c
    WHERE LOWER(c.state) = LOWER('Pennsylvania')     --state name: mandatory user input
        --AND LOWER(c.city) = LOWER('Philadelphia')    --city name: optional user input
    GROUP BY c.state, c.city, c.year
)
SELECT
    acv.state,
    acv.city,
    acv.year,
    acv.total_incidents,
    acv.violent_incidents,
    acv.non_violent_incidents,
    --Prior year total for reference
    LAG(acv.total_incidents) OVER (
        PARTITION BY acv.city, acv.state
        ORDER BY acv.year
    ) AS prev_year_incidents,
    --Positive = more crime than prior year, Negative = less crime than prior year
    acv.total_incidents - LAG(acv.total_incidents) OVER (
        PARTITION BY acv.city, acv.state
        ORDER BY acv.year
    ) AS yoy_change
FROM AnnualCrimeVolume acv
ORDER BY acv.state, acv.city, acv.year;


--Description 11: Takes a state (mandatory), and a bunch of optional fields as user inputs. Returns a filtered and sorted list of properties, for the basic search/browsing experience before any safety ranking is applied.
--Query 11: Non-complex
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
WHERE LOWER(relest.state_name) = LOWER('Pennsylvania')  --state name: mandatory user input
    -- optional inputs
    --AND LOWER(relest.city) = LOWER('Miami')  --city name: optional user input
    --AND relest.price >=      --min price: optional user input
    --AND relest.price <=     --max price: optional user input
    --AND relest.bed >=        --min bedrooms: optional user input
    --AND relest.bath >=       --min bathrooms: optional user input
-- ORDER BY. can be defined by user
