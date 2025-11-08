import openrouteservice
import os
from dotenv import load_dotenv

# Load environment variables (needed if running this script directly)
load_dotenv() 

# Read API Key securely from environment variables, with a placeholder fallback
ORS_API_KEY = os.getenv("ORS_API_KEY", "your-ors-api-key")

# Initialize OpenRouteService Client
client = openrouteservice.Client(key=ORS_API_KEY)

def get_coordinates(place_name):
    """
    Convert a place name into (longitude, latitude) coordinates using OpenRouteService.
    :param place_name: Name of the place (e.g., "New York, USA")
    :return: Tuple (longitude, latitude) or None if not found
    """
    try:
        # Uses OpenRouteService's Geocoding (Pelias) service
        result = client.pelias_search(place_name)
        if result and 'features' in result and len(result['features']) > 0:
            coords = result['features'][0]['geometry']['coordinates']
            return tuple(coords)  # Returns (longitude, latitude)
        else:
            return None
    except Exception as e:
        # In case of API error, returns None
        return None

def get_distance_all_modes(origin_name, destination_name):
    """
    Fetch distance and travel time for all transport modes using OpenRouteService API.
    
    :param origin_name: Place name for the origin
    :param destination_name: Place name for the destination
    :return: Dictionary containing a single distance value & travel times for each mode
    """
    # This function is synchronous (no async def), meaning it will block the script 
    # while waiting for the network calls. This is fine for a command-line utility.
    try:
        # 1. Convert place names to coordinates
        origin_coords = get_coordinates(origin_name)
        destination_coords = get_coordinates(destination_name)

        if not origin_coords or not destination_coords:
            return {"error": "Could not find coordinates for one or both locations."}

        # Travel modes to check
        travel_modes = ["driving-car", "cycling-regular", "foot-walking"]
        results = {}

        # 2. Get route details for driving to find the common distance
        route = client.directions(
            coordinates=[origin_coords, destination_coords],
            profile="driving-car",
            format="geojson"
        )
        
        # CPU-bound: Math calculation to convert meters to kilometers
        distance_km = route['features'][0]['properties']['segments'][0]['distance'] / 1000 
        
        # 3. Fetch travel times for each mode
        for mode in travel_modes:
            # I/O-bound: Network call to OpenRouteService API
            route = client.directions(
                coordinates=[origin_coords, destination_coords],
                profile=mode,
                format="geojson"
            )
            # CPU-bound: Math calculation to convert seconds to minutes
            duration_min = route['features'][0]['properties']['segments'][0]['duration'] / 60 
            
            results[mode] = round(duration_min, 2)  # Store only travel time
        
        # 4. Return the final, formatted result
        return {
            "origin": origin_name,
            "destination": destination_name,
            "distance_km": round(distance_km, 2),  
            "travel_time_min": results
        }
    
    except Exception as e:
        return {"error": str(e)}

# Example Usage: This part makes the file executable on the command line
if __name__ == "__main__":
    origin_place = input("Enter the starting place: ")
    destination_place = input("Enter the destination: ")

    result = get_distance_all_modes(origin_place, destination_place)
    print(result)