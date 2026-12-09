# CIS550Project

## Project Description

Purchasing a home requires evaluating property prices, safety metrics, and neighborhood demographics, but this crucial information remains fragmented across disconnected online platforms. Because these data sources exist in isolated silos, everyday buyers and researchers are forced to rely on incomplete research or gut feelings to make important relocation decisions. 

This application solves the problem by blending these disparate datasets into a unified model. Our application will look to transform the extensive raw rows of data into a consolidated form that users will be able to use to see actionable insights and trends. The idea is to provide a platform that will allow users to have a consolidated source where they can research their housing and relocation options.

---

## Repository Files

Below are the individual component details included in this project:

| File | Description |
| :--- | :--- |
| **`Data_cleaning_milestone_3.ipynb`** | Data cleaning scripts. |
| **`create_tables.sql`** | DDL scripts to create tables. |
| **`queries.sql`** | List of queries which will be used for API implementation and to support the UI functionalities below. |

---

## UI & Application Functionalities

*   **Search Functionality:** Powered by the *Safe Haven Ranking Engine*, this focuses on using a budget, the bed/bath count, and square footage of properties to then rank the safest neighborhoods.
*   **Crime Stats By Location:** Users will be able to see aggregated crime data by location. Users will be able to identify aggregated crime stats for a specific city, state, or zip code.
*   **Demographic Data By Location:** Users will be able to see aggregated demographic data by location. Users will be able to identify aggregated demographic stats for a specific city, state, or zip code.
*   **Property Details Page/Popup:** A property details feature that displays the exact available property details for a specific listing.
*   **Analytics – Crime Seasonality:** A view into Crime Seasonality which provides insight into seasonal patterns of violent and non-violent crimes.
*   **Analytics – Property Value & Crime Dependencies:** Insights into home property values and crime dependencies, focusing on affordability or value realization of the property, city, and other characteristics to identify the “best bang for your buck.”
*   **Analytics – Neighborhood Similarity:** Recommendations for finding related neighborhoods in a statistical sense to allow the user to have multiple similar options.
*   **Analytics – City Leaderboard:** A leaderboard ranking the most affordable and most diverse cities tailored to the user's income band.


## Server details
Following are the steps to setup server side code in local machine.
1. Clone /server folder in your local machine.
2. Open a new terminal (on VS code) and cd in to server folder, then install dependencies.
   cd server --navigate to server folder
   npm install --download and save the required dependencies
3. Create config.json file in /server folder to configure database conncetion details.
   Use following json and fill the database host, port, credentials and databasename.  
   {
    "rds_host": "",
    "rds_port": "",
    "rds_user": "",
    "rds_password": "",
    "rds_db": "",
    "server_host": "localhost",
    "server_port": "8080"
    } 
4. To start the server application run following command in a terminal window
    npm start 