import os
import shutil
import pandas as pd
import chromadb
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer
from pydantic import BaseModel
from typing import List, Optional
import io

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

app = FastAPI(title="VaaS Engine")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ChromaDB
chroma_client = chromadb.PersistentClient(path="./chroma_db")
collection = chroma_client.get_or_create_collection(name="properties")

# Initialize Sentence Transformer
model = SentenceTransformer('all-MiniLM-L6-v2')

class PropertyInput(BaseModel):
    address: Optional[str] = None
    sqft: int
    beds: int
    baths: float
    description: str

class ValuationResponse(BaseModel):
    estimated_value: float
    comps: List[dict]
    base_price: float

# Serve Frontend
app.mount("/_next", StaticFiles(directory="../frontend/out/_next"), name="next")

@app.get("/")
async def read_root():
    return FileResponse("../frontend/out/index.html")

@app.post("/ingest")
async def ingest_data(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        
        # Basic cleaning
        df.dropna(subset=['description', 'price', 'sqft'], inplace=True)
        
        documents = df['description'].tolist()
        metadatas = df.drop(columns=['description']).to_dict('records')
        ids = [str(i) for i in range(len(df))]
        
        # Generate embeddings
        embeddings = model.encode(documents).tolist()
        
        # Add to ChromaDB
        collection.add(
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas,
            ids=ids
        )
        
        return {"message": f"Successfully ingested {len(df)} properties"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/valuate")
def valuate_property(prop: PropertyInput):
    # Generate embedding for the target description
    target_embedding = model.encode([prop.description]).tolist()
    
    # Query ChromaDB for top 5 comps
    results = collection.query(
        query_embeddings=target_embedding,
        n_results=5
    )
    
    comps = []
    total_weight = 0
    weighted_sum = 0
    
    # Process results
    # Chroma returns lists of lists, so we access the first element
    for i in range(len(results['ids'][0])):
        comp_id = results['ids'][0][i]
        metadata = results['metadatas'][0][i]
        distance = results['distances'][0][i]
        document = results['documents'][0][i]
        
        # Simple similarity score (1 - distance) assuming cosine distance
        # Note: Chroma default is L2, but let's just use distance for now or assume it's close enough for ranking
        # For weight, we can use 1 / (1 + distance)
        weight = 1 / (1 + distance)
        
        comp = {
            "id": comp_id,
            "address": metadata.get("address"),
            "price": metadata.get("price"),
            "sqft": metadata.get("sqft"),
            "beds": metadata.get("beds"),
            "baths": metadata.get("baths"),
            "description": document,
            "similarity_score": weight, # Raw weight for now
            "adjustment_factors": []
        }
        
        # Calculate Adjustment Factors
        # 1. Sqft Adjustment
        sqft_diff = prop.sqft - comp['sqft']
        sqft_adj = sqft_diff * 150 # Assume $150 per sqft adjustment
        comp['adjustment_factors'].append(f"Sqft diff: {sqft_diff}. Adj: ${sqft_adj}")
        
        # 2. Beds Adjustment
        beds_diff = prop.beds - comp['beds']
        beds_adj = beds_diff * 10000 # Assume $10k per bed
        comp['adjustment_factors'].append(f"Beds diff: {beds_diff}. Adj: ${beds_adj}")
        
        adjusted_price = comp['price'] + sqft_adj + beds_adj
        comp['adjusted_price'] = adjusted_price
        
        comps.append(comp)
        
        weighted_sum += adjusted_price * weight
        total_weight += weight
        
    baseline_price = weighted_sum / total_weight if total_weight > 0 else 0
    
    return {
        "estimated_value": round(baseline_price, 2),
        "base_price": round(baseline_price, 2), # Initial estimate
        "comps": comps
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
