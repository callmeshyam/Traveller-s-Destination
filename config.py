import os
from dotenv import load_dotenv

load_dotenv()  # Load environment variables

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
# AZURE_OPENAI_ENDPOINT = "https://ai-aihackthonhub282549186415.openai.azure.com"
# AZURE_OPENAI_DEPLOYMENT = "gpt-4"
WEATHER_API_KEY = os.getenv("WEATHER_API_KEY")  # Replace with your actual key

# Flight API Key (for future use)
FLIGHT_API_KEY = os.getenv("FLIGHT_API_KEY")

# Amadeus API Key for Hotels
AMADEUS_API_KEY = os.getenv("AMADEUS_API_KEY")

# Azure CosmosDB Connection
COSMOSDB_URL = os.getenv("COSMOSDB_URL") 
COSMOSDB_KEY = os.getenv("COSMOSDB_KEY")
COSMOSDB_DATABASE = "travel_assistant"
COSMOSDB_CONTAINER = "itineraries"