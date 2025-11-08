from fastapi import APIRouter, HTTPException
# Using the correct library for Gemini
import google.generativeai as genai
# Import the new key variable
from config import GEMINI_API_KEY 

router = APIRouter()

# Configure the Gemini client using the key from config.py
# The client object is usually created once when the app starts
genai.configure(api_key=GEMINI_API_KEY)

# Use a fast, recommended Gemini model
model = genai.GenerativeModel('gemini-2.5-flash') 

@router.post("/")
# Function must be async because the API call involves waiting (I/O-bound)
async def get_travel_recommendation(user_query: dict):
    print("Received Request:", user_query)  # Debugging line
    
    # Simple input validation
    required_keys = ['days', 'destination', 'interests']
    if not all(key in user_query for key in required_keys):
        # Raise a FastAPI HTTP exception for clear error feedback
        raise HTTPException(status_code=400, detail="Missing required fields: days, destination, interests")

    # Build the prompt for Gemini (CPU-bound string manipulation)
    query_text = (
    f"Please act as a professional travel itinerary planner. " # <-- Added System Instruction
    f"Suggest a detailed 5-day tourist itinerary in {user_query['destination']} "
    f"with a clear focus on the requested tourist activities: {', '.join(user_query.get('interests', []))}."
    f"Provide the output as a numbered, day-by-day sightseeing and activity schedule." # <-- Added Output Constraint
    )
    
    try:
        # Use the asynchronous call method (await is necessary here)
        response = await model.generate_content_async(
            query_text,
            generation_config=genai.types.GenerationConfig(
                max_output_tokens=1000 
            )
        )
        
        # Check if the response is valid and return the text
        if not response.text:
            raise HTTPException(status_code=500, detail="AI response was empty or blocked by safety settings.")
            
        # Return the generated text (response.text is the itinerary content)
        return {"itinerary": response.text}

    except Exception as e:
        print("Error calling Google Generative AI:", str(e))
        # Send a clean 500 error back to the user
        raise HTTPException(status_code=500, detail=f"Failed to get a response from AI: {str(e)}")