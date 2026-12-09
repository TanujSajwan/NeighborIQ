-- Created table for census
CREATE TABLE public.census (
    year INT,
    CensusId INT,
    State VARCHAR(50),
    County VARCHAR(50),
    TotalPop INT,
    Men INT,
    Women INT,
    Hispanic DECIMAL(5,2),
    White DECIMAL(5,2),
    Black DECIMAL(5,2),
    Native DECIMAL(5,2),
    Asian DECIMAL(5,2),
    Pacific DECIMAL(5,2),
    Citizen INT,
    Income DECIMAL(10,2),
    IncomePerCap INT,
    Poverty DECIMAL(5,2),
    ChildPoverty DECIMAL(5,2),
    Professional DECIMAL(5,2),
    Service DECIMAL(5,2),
    Office DECIMAL(5,2),
    Construction DECIMAL(5,2),
    Production DECIMAL(5,2),
    Drive DECIMAL(5,2),
    Carpool DECIMAL(5,2),
    Transit DECIMAL(5,2),
    Walk DECIMAL(5,2),
    OtherTransp DECIMAL(5,2),
    WorkAtHome DECIMAL(5,2),
    MeanCommute DECIMAL(5,2),
    Employed INT,
    PrivateWork DECIMAL(5,2),
    PublicWork DECIMAL(5,2),
    SelfEmployed DECIMAL(5,2),
    FamilyWork DECIMAL(5,2),
    Unemployment DECIMAL(5,2),
    income_missing BOOLEAN
);

-- Created table for city mapping
CREATE TABLE public.mapping (
    city VARCHAR(50),
    city_ascii VARCHAR(50),
    state_id VARCHAR(50),
    state_name VARCHAR(50),
    county_fips INT,
    county_name VARCHAR(50),
    lat DECIMAL(10,2),
    lng DECIMAL(10,2),
    population INT,
    density INT,
    source VARCHAR(50),
    military BOOLEAN,
    incporporated BOOLEAN,
    timezone VARCHAR(50),
    ranking INT,
    zips VARCHAR(500),
    id VARCHAR(50)
);

-- Created table for crime
CREATE TABLE public.crime (
    recordId INT,
    agencyCode VARCHAR(50),
    agencyName VARCHAR(50),
    agencyType VARCHAR(50),
    city VARCHAR(50),
    state VARCHAR(50),
    year INT,
    month VARCHAR(50),
    incident INT,
    crimeType VARCHAR(50),
    crimeSolved BOOLEAN,
    victimSex VARCHAR(50),
    victimAge DECIMAL(4,2),
    victimRace VARCHAR(50),
    victimEthnicity VARCHAR(50),
    perpetratorSex VARCHAR(50),
    perpetratorAge INT,
    perpetratorRace VARCHAR(50),
    perpetratorEthnicity VARCHAR(50),
    relationship VARCHAR(50),
    weapon VARCHAR(50),
    victimCount INT,
    perpetratorCount INT,
    recordSource VARCHAR(50),
    incidentDate DATE
);

-- Created table for real estate
CREATE TABLE public.realEstate (
    status VARCHAR(50),
    price DECIMAL(10,2),
    bed DECIMAL(4,2),
    bath DECIMAL(4,2),
    acre_lot DECIMAL(4,2),
    city VARCHAR(50),
    state VARCHAR(50),
    zip_code INT,
    house_size DECIMAL(10,2),
    prev_sold_date DATE,
    state_name VARCHAR(50)
);

-- SELECT *
-- FROM realEstate
-- LIMIT 100;
--
-- TRUNCATE TABLE census;

