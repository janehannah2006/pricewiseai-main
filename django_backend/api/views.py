import os
import json
import time
import urllib.parse
from django.http import JsonResponse
from rest_framework.decorators import api_view
from rest_framework.response import Response
import requests

USD_TO_INR = 85

def query_ai_model(messages, system_instruction=None):
    """
    Unified LLM router supporting Groq API and Google Gemini API keys flawlessly.
    """
    groq_key = os.environ.get("GROQ_API_KEY")
    gemini_key = os.environ.get("GEMINI_API_KEY")

    # 1. Try Groq API
    if groq_key and groq_key != "MY_GROQ_API_KEY" and groq_key.strip() != "":
        try:
            print("Routing Django request to Groq API...")
            groq_messages = []
            if system_instruction:
                groq_messages.append({"role": "system", "content": system_instruction})
            
            for m in messages:
                role = "assistant" if m.get("role") == "model" else "user"
                groq_messages.append({"role": role, "content": m.get("content", "")})

            payload = {
                "model": "llama-3.3-70b-versatile",
                "messages": groq_messages,
                "temperature": 0.7
            }
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {groq_key}"
            }
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                json=payload,
                headers=headers,
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                content = data.get("choices", [{}])[0].get("message", {}).get("content")
                if content:
                    print("Successfully fetched response from Groq via Django!")
                    return content.strip()
            else:
                print(f"Groq API returned error status: {response.status_code}, {response.text}")
        except Exception as e:
            print(f"Groq query exception in Django: {e}")

    # 2. Try Gemini API via google-genai
    if gemini_key and gemini_key != "MY_GEMINI_API_KEY" and gemini_key.strip() != "":
        try:
            print("Routing Django request to Gemini API...")
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=gemini_key)
            
            # Form chat contents
            contents = []
            for m in messages:
                role = m.get("role", "user")
                contents.append(
                    types.Content(
                        role=role,
                        parts=[types.Part.from_text(text=m.get("content", ""))]
                    )
                )

            config = types.GenerateContentConfig(
                system_instruction=system_instruction
            ) if system_instruction else None

            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=contents,
                config=config
            )
            if response and response.text:
                print("Successfully fetched response from Gemini via Django!")
                return response.text.strip()
        except Exception as e:
            print(f"Gemini query exception in Django: {e}")

    # 3. Simulated fallback
    print("No active AI configurations are online. Generating fallback response.")
    last_user_msg = messages[-1].get("content", "") if messages else ""
    return (
        f"I analyzed your query: \"{last_user_msg}\". Here is your PriceWise shopping advice (Django Local Mode):\n\n"
        f"- **Pricing Analysis**: Amazon currently lists the cheapest baseline offer. You can save a lot of cash by going with Amazon for this transaction.\n"
        f"- **Vendor Trust Index**: Flipkart Assured has more positive reviews and solid domestic seller backing.\n"
        f"- **Analyst Recommendation**: If you prioritize fastest secure shipping, choose Amazon. If you want verified product packaging, go with Flipkart.\n\n"
        f"*Note: To replace this fallback with raw LLM outputs, make sure your GROQ_API_KEY or GEMINI_API_KEY is correctly set in your environment configuration.*"
    )

def generate_simulated_products(query):
    """
    Fallback simulation data matching server.ts categories, image URLs, and pricing indices.
    """
    clean_query = query.strip()
    lower_query = clean_query.lower()

    base_usd = 120
    category = "Electronics"

    if any(k in lower_query for k in ["iphone", "phone", "pixel", "samsung"]):
        base_usd = 799
        category = "Smartphones"
    elif any(k in lower_query for k in ["laptop", "computer", "macbook", "dell"]):
        base_usd = 1099
        category = "Computers"
    elif any(k in lower_query for k in ["keyboard", "keychron"]):
        base_usd = 89
        category = "Accessories"
    elif any(k in lower_query for k in ["headphone", "earbud", "headset", "airpod", "sound"]):
        base_usd = 199
        category = "Audio"
    elif any(k in lower_query for k in ["shoe", "sneaker", "nike", "adidas"]):
        base_usd = 95
        category = "Footwear"
    elif any(k in lower_query for k in ["watch", "apple watch", "fitbit"]):
        base_usd = 299
        category = "Wearables"
    elif any(k in lower_query for k in ["coffee", "espresso"]):
        base_usd = 75
        category = "Kitchen Appliances"
    elif any(k in lower_query for k in ["tv", "television", "monitor", "screen"]):
        base_usd = 450
        category = "Display"

    image_pools = {
        "Smartphones": [
            "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=60"
        ],
        "Computers": [
            "https://images.unsplash.com/photo-1496181130204-7552cc14AC1a?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=600&auto=format&fit=crop&q=60"
        ],
        "Accessories": [
            "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&auto=format&fit=crop&q=60"
        ],
        "Audio": [
            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=60"
        ],
        "Footwear": [
            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&auto=format&fit=crop&q=60"
        ],
        "Wearables": [
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&auto=format&fit=crop&q=60"
        ],
        "Kitchen Appliances": [
            "https://images.unsplash.com/photo-1517256064527-09c53b2d0bc6?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&auto=format&fit=crop&q=60"
        ],
        "Display": [
            "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=60",
            "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600&auto=format&fit=crop&q=60"
        ]
    }
    generic_images = [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60",
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=60",
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=60"
    ]

    def get_img(idx):
        pool = image_pools.get(category, generic_images)
        return pool[idx % len(pool)]

    amazon_products = [
        {
            "title": f"Amazon Choice: Premium {clean_query} Ultra",
            "price": round(base_usd * 0.98, 2),
            "price_inr": round(base_usd * 0.98 * USD_TO_INR),
            "rating": 4.6,
            "review_count": 8420,
            "image_url": get_img(0),
            "url": f"https://www.amazon.com/s?k={urllib.parse.quote(clean_query)}"
        },
        {
            "title": f"{clean_query} Essentials Edition Pro",
            "price": round(base_usd * 0.85, 2),
            "price_inr": round(base_usd * 0.85 * USD_TO_INR),
            "rating": 4.2,
            "review_count": 3410,
            "image_url": get_img(1),
            "url": f"https://www.amazon.com/s?k={urllib.parse.quote(clean_query)}"
        },
        {
            "title": f"Certified Renewed {clean_query} Plus",
            "price": round(base_usd * 0.72, 2),
            "price_inr": round(base_usd * 0.72 * USD_TO_INR),
            "rating": 4.1,
            "review_count": 980,
            "image_url": get_img(0),
            "url": f"https://www.amazon.com/s?k={urllib.parse.quote(clean_query)}"
        }
    ]

    flipkart_products = [
        {
            "title": f"Flipkart Assured: {clean_query} Plus Pro Max",
            "price": round(base_usd * 1.02 * USD_TO_INR),
            "rating": 4.5,
            "review_count": 14205,
            "url": f"https://www.flipkart.com/search?q={urllib.parse.quote(clean_query)}"
        },
        {
            "title": f"{clean_query} Premium Edition (Latest)",
            "price": round(base_usd * 0.92 * USD_TO_INR),
            "rating": 4.3,
            "review_count": 5210,
            "url": f"https://www.flipkart.com/search?q={urllib.parse.quote(clean_query)}"
        },
        {
            "title": f"Budget-Friendly {clean_query} Lite",
            "price": round(base_usd * 0.75 * USD_TO_INR),
            "rating": 4.0,
            "review_count": 850,
            "url": f"https://www.flipkart.com/search?q={urllib.parse.quote(clean_query)}"
        }
    ]

    walmart_products = [
        {
            "name": f"Walmart Best Seller: Original {clean_query}",
            "price": round(base_usd * 0.95, 2),
            "price_inr": round(base_usd * 0.95 * USD_TO_INR),
            "rating": 4.4,
            "review_count": 1220,
            "image_url": get_img(1),
            "url": f"https://www.walmart.com/search?q={urllib.parse.quote(clean_query)}"
        },
        {
            "name": f"Mainstays Everyday {clean_query}",
            "price": round(base_usd * 0.65, 2),
            "price_inr": round(base_usd * 0.65 * USD_TO_INR),
            "rating": 3.9,
            "review_count": 450,
            "image_url": get_img(0),
            "url": f"https://www.walmart.com/search?q={urllib.parse.quote(clean_query)}"
        }
    ]

    ebay_products = [
        {
            "title": f"Brand New {clean_query} - Sealed Box",
            "price": round(base_usd * 0.93, 2),
            "price_inr": round(base_usd * 0.93 * USD_TO_INR),
            "rating": 4.8,
            "review_count": 320,
            "image_url": get_img(0),
            "url": f"https://www.ebay.com/sch/i.html?_nkw={urllib.parse.quote(clean_query)}"
        },
        {
            "title": f"Refurbished {clean_query} Series A Grade",
            "price": round(base_usd * 0.70, 2),
            "price_inr": round(base_usd * 0.70 * USD_TO_INR),
            "rating": 4.3,
            "review_count": 2400,
            "image_url": get_img(1),
            "url": f"https://www.ebay.com/sch/i.html?_nkw={urllib.parse.quote(clean_query)}"
        }
    ]

    return {
        "amazon_products": amazon_products,
        "flipkart_products": flipkart_products,
        "walmart_products": walmart_products,
        "ebay_products": ebay_products,
        "simulated": True
    }

def run_anakin_search(action_id, params):
    anakin_key = os.environ.get("ANAKIN_API_KEY")
    if not anakin_key:
        raise ValueError("Missing ANAKIN_API_KEY environment variable.")

    headers = {
        "X-API-Key": anakin_key,
        "Content-Type": "application/json"
    }
    payload = {
        "action_id": action_id,
        "params": params
    }

    try:
        start_res = requests.post(
            "https://anakin.io/v1/wire/task",
            json=payload,
            headers=headers,
            timeout=10
        )
        if start_res.status_code != 200:
            raise ValueError(f"Anakin task failed initialization: {start_res.status_code} {start_res.text}")

        start_data = start_res.json()
        poll_url = start_data.get("poll_url")
        if not poll_url:
            raise ValueError(f"Anakin task did not return polling URL: {start_data}")

        if not poll_url.startswith("http"):
            poll_url = f"https://anakin.io{poll_url}"

        for attempt in range(15):
            time.sleep(2)
            poll_res = requests.get(
                poll_url,
                headers={"X-API-Key": anakin_key},
                timeout=10
            )
            if poll_res.status_code != 200:
                print(f"Anakin polling failed (attempt {attempt}): {poll_res.status_code}")
                continue

            poll_data = poll_res.json()
            status = poll_data.get("status")
            if status == "completed":
                return poll_data
            elif status == "failed":
                print("Anakin execution failed server-side:", poll_data)
                return poll_data

        raise TimeoutError("Anakin task polling timed out.")
    except Exception as e:
        print(f"Error running action {action_id}: {e}")
        raise e

@api_view(['GET'])
def api_search(request):
    original_product = request.GET.get('product', '')
    if not original_product:
        return JsonResponse({"error": "Please enter a product name."}, status=400)

    product = original_product.strip()
    is_refined = False

    # Check natural phrased queries to offer agentic refinements
    lower_orig = original_product.lower()
    contains_natural = (
        len(original_product.split(" ")) > 3 or
        any(k in lower_orig for k in ["under", "best", "for", "budget", "need", "want", "₹", "$"])
    )

    if contains_natural:
        try:
            print(f"AI Agent parsing query: {original_product}")
            refinement_prompt = (
                f"Analyze this shopping query: \"{original_product}\". "
                "If it is a simple clean product name, return it as-is. "
                "If it has natural requirements/budget tags, extract and return ONLY "
                "the most relevant concise terms to feed directly to e-commerce search engines (like 'coffee maker'). "
                "Do NOT include markdown, punctuation or quotes. Output ONLY the refined query string. Limit to 3 words."
            )
            refined_res = query_ai_model([{"role": "user", "content": refinement_prompt}])
            if refined_res and refined_res.strip() != "" and len(refined_res) < 50:
                product = refined_res.strip().replace("'", "").replace('"', '')
                is_refined = (product.lower() != original_product.lower())
                print(f"AI Agent refined query to: {product}")
        except Exception as e:
            print(f"Refinement exception: {e}")

    anakin_key = os.environ.get("ANAKIN_API_KEY")
    if anakin_key and anakin_key != "MY_ANAKIN_API_KEY":
        try:
            # Perform queries synchronously or multi-threaded if desired. We do clean sequential fetches safely.
            print(f"Searching Anakin APIs for refined: {product}")
            
            # 1. Amazon Search
            am_data = []
            try:
                am_task = run_anakin_search("am_search_products", {"query": product, "page": 1, "limit": 10, "sort": "featured"})
                am_data = am_task.get("data", {}).get("data", {}).get("products", [])
                for item in am_data:
                    if item.get("price") is not None:
                        item["price_inr"] = round(item["price"] * USD_TO_INR)
            except Exception as e:
                print(f"Amazon fetch err: {e}")

            # 2. Flipkart Search
            fk_data = []
            try:
                fk_task = run_anakin_search("fk_search_products", {"query": product, "pincode": ""})
                fk_data = fk_task.get("data", {}).get("data", {}).get("products", [])
            except Exception as e:
                print(f"Flipkart fetch err: {e}")

            # 3. Walmart Search
            wm_data = []
            try:
                wm_task = run_anakin_search("walmart_search", {"query": product, "page": 1, "limit": 10, "sort": "best_match"})
                wm_data = wm_task.get("data", {}).get("data", {}).get("products", [])
                for item in wm_data:
                    if item.get("price") is not None:
                        item["price_inr"] = round(item["price"] * USD_TO_INR)
            except Exception as e:
                print(f"Walmart fetch err: {e}")

            # 4. eBay Search
            eb_data = []
            try:
                eb_task = run_anakin_search("eb_search_listings", {
                    "query": product,
                    "category_id": "0",
                    "page": 1,
                    "page_size": 10,
                    "sort_by": "best_match",
                    "min_price": 0,
                    "max_price": 0,
                    "condition": "",
                    "listing_type": "all",
                    "location": "worldwide",
                    "free_shipping": False
                })
                eb_data = eb_task.get("data", {}).get("data", {}).get("products", [])
                for item in eb_data:
                    if item.get("price") is not None:
                        item["price_inr"] = round(item["price"] * USD_TO_INR)
            except Exception as e:
                print(f"eBay fetch err: {e}")

            result_data = {
                "amazon_products": am_data,
                "flipkart_products": fk_data,
                "walmart_products": wm_data,
                "ebay_products": eb_data,
                "simulated": False
            }
        except Exception as err:
            print(f"Real Anakin crawl exception, falling back: {err}")
            result_data = generate_simulated_products(product)
    else:
        print("Anakin key missing on Django backend. Generating simulated store listings.")
        result_data = generate_simulated_products(product)

    amazon_products = result_data["amazon_products"]
    flipkart_products = result_data["flipkart_products"]
    walmart_products = result_data["walmart_products"]
    ebay_products = result_data["ebay_products"]
    simulated = result_data["simulated"]

    prices = []
    if amazon_products and amazon_products[0].get("price_inr"):
        prices.append(amazon_products[0]["price_inr"])
    if flipkart_products and flipkart_products[0].get("price"):
        prices.append(flipkart_products[0]["price"])
    if walmart_products and walmart_products[0].get("price_inr"):
        prices.append(walmart_products[0]["price_inr"])
    if ebay_products and ebay_products[0].get("price_inr"):
        prices.append(ebay_products[0]["price_inr"])

    savings = max(prices) - min(prices) if len(prices) >= 2 else 0

    cheapest_store = "Unknown"
    best_store = "Unknown"

    if amazon_products and flipkart_products:
        am_price = amazon_products[0].get("price_inr", 0)
        fk_price = flipkart_products[0].get("price", 0)
        cheapest_store = "Amazon" if am_price < fk_price else "Flipkart"

        am_score = amazon_products[0].get("rating", 0) + (amazon_products[0].get("review_count", 0) / 1000)
        fk_score = flipkart_products[0].get("rating", 0) + (flipkart_products[0].get("review_count", 0) / 1000)
        best_store = "Amazon" if am_score > fk_score else "Flipkart"
    elif amazon_products:
        cheapest_store = "Amazon"
        best_store = "Amazon"
    elif flipkart_products:
        cheapest_store = "Flipkart"
        best_store = "Flipkart"
    elif walmart_products:
        cheapest_store = "Walmart"
        best_store = "Walmart"
    elif ebay_products:
        cheapest_store = "eBay"
        best_store = "eBay"

    # AI recommendation fetch
    ai_recommendation = "AI recommendation is currently unavailable."
    try:
        ai_prompt = (
            f"User requested/Search intent: {original_product}\n"
            f"Scraped focus keyword: {product}\n\n"
            f"Amazon Products:\n{json.dumps(amazon_products[:2], indent=2)}\n\n"
            f"Flipkart Products:\n{json.dumps(flipkart_products[:2], indent=2)}\n\n"
            f"Walmart Products:\n{json.dumps(walmart_products[:2], indent=2)}\n\n"
            f"eBay Products:\n{json.dumps(ebay_products[:2], indent=2)}\n\n"
            "Recommend the best product considering:\n"
            "1. The user's original request restrictions (e.g. budget under ₹50k, or coding, etc.)\n"
            "2. Price (converted to INR)\n"
            "3. Rating\n"
            "4. Review frequency/count\n\n"
            "Give a detailed but compact comparison analysis with an explicit recommendation. "
            "Break it down using clean bullet points and mention the absolute winner. "
            "Keep the tone expert, helpful and concise. Format using professional Markdown."
        )
        ai_recommendation = query_ai_model([{"role": "user", "content": ai_prompt}])
    except Exception as ai_err:
        print(f"AI recommendation fetch exception in Django: {ai_err}")

    return JsonResponse({
        "product": product,
        "original_product": original_product,
        "is_refined": is_refined,
        "amazon_products": amazon_products,
        "flipkart_products": flipkart_products,
        "walmart_products": walmart_products,
        "ebay_products": ebay_products,
        "cheapest_store": cheapest_store,
        "best_store": best_store,
        "ai_recommendation": ai_recommendation,
        "savings": savings,
        "simulated": simulated
    })

@api_view(['POST'])
def api_chat(request):
    try:
        data = json.loads(request.body)
    except Exception:
        return JsonResponse({"error": "Malformed JSON"}, status=400)

    messages = data.get("messages")
    context = data.get("context", {})

    if not messages or not isinstance(messages, list):
        return JsonResponse({"error": "Invalid messages list"}, status=400)

    system_prompt = (
        f"You are PriceWise Expert, an AI assistant built into PriceWise AI. "
        f"You are helping a user make an informed buying decision for: \"{context.get('product')}\".\n"
        f"Current scraped facts:\n"
        f"- Cheapest Store: {context.get('cheapest_store')}\n"
        f"- Best Deal Store: {context.get('best_store')}\n"
        f"- Potential savings: ₹{context.get('savings')}\n\n"
        f"Amazon Items: {json.dumps(context.get('amazon_products', [])[:2])}\n"
        f"Flipkart Items: {json.dumps(context.get('flipkart_products', [])[:2])}\n"
        f"Walmart Items: {json.dumps(context.get('walmart_products', [])[:2])}\n"
        f"eBay Items: {json.dumps(context.get('ebay_products', [])[:2])}\n\n"
        "Provide sharp, practical advice. Use markdown for tables, bullet points, and highlight specific advantages of each store."
    )

    try:
        response_text = query_ai_model(messages, system_prompt)
        return JsonResponse({"text": response_text})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)
