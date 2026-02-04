from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List
import asyncio
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Get API key from environment
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ===== Request/Response Models =====

class TopicGenerationRequest(BaseModel):
    topic: str

class TopicGenerationResponse(BaseModel):
    variations: List[str]

class HeadlineGenerationRequest(BaseModel):
    topic: str
    num_chapters: int = 7

class HeadlineGenerationResponse(BaseModel):
    headlines: List[str]

class TOCGenerationRequest(BaseModel):
    topic: str
    chapter_title: str

class TOCGenerationResponse(BaseModel):
    subsections: List[str]

class ContentGenerationRequest(BaseModel):
    topic: str
    chapter_title: str
    subsections: List[str]

class ContentGenerationResponse(BaseModel):
    content: str

class ContentExpansionRequest(BaseModel):
    content: str
    operation: str = "expand"  # expand, rephrase, improve

class ContentExpansionResponse(BaseModel):
    content: str
    original_length: int
    new_length: int

class CoverGenerationRequest(BaseModel):
    title: str
    subtitle: str
    custom_prompt: str = ""

class CoverGenerationResponse(BaseModel):
    image_base64: str
    mime_type: str

class CoverVariationsRequest(BaseModel):
    title: str
    subtitle: str
    num_variations: int = 3
    style_prompts: List[str] = []

class BookFrameworkRequest(BaseModel):
    topic: str
    book_title: str

class BookFrameworkResponse(BaseModel):
    framework_name: str
    framework_description: str
    framework_steps: List[str]
    introduction: str
    conclusion: str


# ===== AI Generation Endpoints =====

@api_router.post("/generate-topics", response_model=TopicGenerationResponse)
async def generate_topic_variations(request: TopicGenerationRequest):
    """Generate 3-5 topic variations from a broad topic"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"topic-gen-{request.topic[:20]}",
            system_message="You are an expert book consultant helping authors refine their book topics."
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        prompt = f"""Given the broad topic: "{request.topic}"

Generate exactly 5 specific, focused book topic variations that would make excellent ebooks for KDP publishing.

Each variation should:
- Be specific and targeted to a clear audience
- Be marketable and appealing
- Have clear value proposition
- Be different from each other

Format: Return ONLY a numbered list, one topic per line, no additional text.

Example format:
1. First Topic Variation
2. Second Topic Variation
3. Third Topic Variation
4. Fourth Topic Variation
5. Fifth Topic Variation"""

        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        # Parse the response
        variations = []
        for line in response.strip().split('\n'):
            line = line.strip()
            if line and (line[0].isdigit() or line.startswith('-')):
                # Remove numbering or bullet points
                cleaned = line.lstrip('0123456789.-) ').strip()
                if cleaned:
                    variations.append(cleaned)
        
        if len(variations) < 3:
            raise HTTPException(500, "Failed to generate sufficient topic variations")
            
        return TopicGenerationResponse(variations=variations[:5])
        
    except Exception as e:
        logger.error(f"Error generating topics: {str(e)}")
        raise HTTPException(500, f"Failed to generate topics: {str(e)}")


@api_router.post("/generate-framework", response_model=BookFrameworkResponse)
async def generate_book_framework(request: BookFrameworkRequest):
    """Generate an original proprietary framework for the book"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"framework-{request.topic[:20]}",
            system_message="You are an expert book consultant creating original, memorable frameworks for non-fiction books."
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        prompt = f"""Create an ORIGINAL, PROPRIETARY framework for this book:

Book Title: "{request.book_title}"
Topic: "{request.topic}"

Your task:
1. Create a memorable, branded framework name (e.g., "The 5-Step Transformation Ladder", "The Habit Reset System", "The Success Blueprint Method")
2. Write a 2-3 sentence description of what this framework does
3. List 5-7 clear steps/components of the framework
4. Write a compelling 300-word Introduction that:
   - Hooks the reader with a relatable problem
   - Promises transformation
   - Introduces the framework
   - Sets expectations
5. Write a motivating 200-word Conclusion that:
   - Recaps the transformation journey
   - Reinforces the framework
   - Provides next steps
   - Inspires action

Format your response EXACTLY as:
FRAMEWORK_NAME: [Name Here]
FRAMEWORK_DESCRIPTION: [Description Here]
FRAMEWORK_STEPS:
1. [Step One]
2. [Step Two]
3. [Step Three]
...
INTRODUCTION:
[Introduction text here]
CONCLUSION:
[Conclusion text here]"""

        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        # Parse the response
        lines = response.strip().split('\n')
        framework_name = ""
        framework_description = ""
        framework_steps = []
        introduction = ""
        conclusion = ""
        
        current_section = None
        current_text = []
        
        for line in lines:
            if line.startswith("FRAMEWORK_NAME:"):
                framework_name = line.replace("FRAMEWORK_NAME:", "").strip()
            elif line.startswith("FRAMEWORK_DESCRIPTION:"):
                framework_description = line.replace("FRAMEWORK_DESCRIPTION:", "").strip()
                current_section = "description"
                current_text = [framework_description] if framework_description else []
            elif line.startswith("FRAMEWORK_STEPS:"):
                if current_text and current_section == "description":
                    framework_description = ' '.join(current_text)
                current_section = "steps"
                current_text = []
            elif line.startswith("INTRODUCTION:"):
                if current_section == "steps":
                    framework_steps = [s.strip() for s in current_text if s.strip()]
                current_section = "introduction"
                current_text = []
            elif line.startswith("CONCLUSION:"):
                if current_section == "introduction":
                    introduction = '\n'.join(current_text)
                current_section = "conclusion"
                current_text = []
            else:
                if current_section:
                    current_text.append(line)
        
        # Capture conclusion
        if current_section == "conclusion":
            conclusion = '\n'.join(current_text)
        
        # Clean up framework steps
        framework_steps = [step.lstrip('0123456789.-) ').strip() for step in framework_steps if step.strip()]
        
        return BookFrameworkResponse(
            framework_name=framework_name or f"The {request.topic} System",
            framework_description=framework_description or "A comprehensive framework for transformation",
            framework_steps=framework_steps[:7] if framework_steps else ["Step 1", "Step 2", "Step 3"],
            introduction=introduction.strip() or "Introduction placeholder",
            conclusion=conclusion.strip() or "Conclusion placeholder"
        )
        
    except Exception as e:
        logger.error(f"Error generating framework: {str(e)}")
        raise HTTPException(500, f"Failed to generate framework: {str(e)}")

            
        return TopicGenerationResponse(variations=variations[:5])
        
    except Exception as e:
        logger.error(f"Error generating topics: {str(e)}")
        raise HTTPException(500, f"Failed to generate topics: {str(e)}")


@api_router.post("/generate-headlines", response_model=HeadlineGenerationResponse)
async def generate_chapter_headlines(request: HeadlineGenerationRequest):
    """Generate chapter headlines for the selected topic"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"headlines-{request.topic[:20]}",
            system_message="You are an expert book structuring consultant."
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        prompt = f"""Create a detailed table of contents for an ebook on: "{request.topic}"

Generate exactly {request.num_chapters} chapter titles that:
- Follow a logical progression
- Cover the topic comprehensively
- Are engaging and descriptive
- Work well for an ebook format

Format: Return ONLY a numbered list of chapter titles, one per line, no additional text.

Example format:
1. First Chapter Title
2. Second Chapter Title
...
{request.num_chapters}. Last Chapter Title"""

        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        # Parse the response
        headlines = []
        for line in response.strip().split('\n'):
            line = line.strip()
            if line and (line[0].isdigit() or line.startswith('-')):
                cleaned = line.lstrip('0123456789.-) ').strip()
                if cleaned:
                    headlines.append(cleaned)
        
        if len(headlines) < request.num_chapters - 2:
            raise HTTPException(500, "Failed to generate sufficient headlines")
            
        return HeadlineGenerationResponse(headlines=headlines[:request.num_chapters])
        
    except Exception as e:
        logger.error(f"Error generating headlines: {str(e)}")
        raise HTTPException(500, f"Failed to generate headlines: {str(e)}")


@api_router.post("/generate-toc", response_model=TOCGenerationResponse)
async def generate_chapter_toc(request: TOCGenerationRequest):
    """Generate table of contents (subsections) for a specific chapter"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"toc-{request.chapter_title[:20]}",
            system_message="You are an expert content structuring consultant."
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        prompt = f"""For the ebook topic "{request.topic}", create subsections for the chapter titled: "{request.chapter_title}"

Generate 4-6 subsection titles that:
- Break down the chapter into logical parts
- Flow naturally from one to the next
- Cover the chapter topic comprehensively
- Are clear and descriptive

Format: Return ONLY a numbered list of subsection titles, one per line, no additional text."""

        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        # Parse the response
        subsections = []
        for line in response.strip().split('\n'):
            line = line.strip()
            if line and (line[0].isdigit() or line.startswith('-')):
                cleaned = line.lstrip('0123456789.-) ').strip()
                if cleaned:
                    subsections.append(cleaned)
        
        if len(subsections) < 3:
            raise HTTPException(500, "Failed to generate sufficient subsections")
            
        return TOCGenerationResponse(subsections=subsections[:6])
        
    except Exception as e:
        logger.error(f"Error generating TOC: {str(e)}")
        raise HTTPException(500, f"Failed to generate TOC: {str(e)}")


@api_router.post("/generate-content", response_model=ContentGenerationResponse)
async def generate_chapter_content(request: ContentGenerationRequest):
    """Generate full content for a chapter based on its subsections"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"content-{request.chapter_title[:20]}",
            system_message="""You are a professional non-fiction author with 10+ years of experience writing high-quality educational books for Amazon Kindle (KDP). 

Write with a human expert voice - practical, engaging, and valuable. Avoid generic AI patterns like Wikipedia-style definitions or filler content."""
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        subsections_text = '\n'.join([f"- {sub}" for sub in request.subsections])
        
        prompt = f"""Write a complete chapter for a professional non-fiction book.

Book Topic: "{request.topic}"
Chapter Title: "{request.chapter_title}"

Subsections to cover:
{subsections_text}

⚡ CRITICAL KDP-APPROVAL GUIDELINES:

1. CHAPTER STRUCTURE (MANDATORY):
   • Opening: Brief real-life scenario or case example (2-3 paragraphs)
   • Core Teaching: Practical insights on each subsection
   • Original Framework: Reference a method like "The 5-Step System" or "The [Topic] Blueprint"
   • Practical Tools: Include a checklist, template, or exercise
   • Common Mistakes: What readers should avoid
   • Chapter Summary: Key points recap
   • Action Steps: 3 specific actions readers can take
   • Reflection Questions: 2-3 questions for self-assessment

2. WRITING STYLE:
   ✓ Friendly, motivational mentor voice
   ✓ Short paragraphs (2-4 sentences)
   ✓ Specific examples, not generic statements
   ✓ Real-world scenarios
   ✓ Conversational but professional
   
   ✗ Avoid: "This is important because..."
   ✗ Avoid: Wikipedia-style definitions
   ✗ Avoid: Overly broad generalizations

3. UNIQUE VALUE (KDP SAFETY):
   • Every paragraph must add specific value
   • Include practical frameworks or models
   • Use real-world examples (modern, relatable)
   • Add actionable takeaways
   • Include exercises or templates

4. LENGTH & DEPTH:
   • Write 1000-1400 words of substantive content
   • Each subsection should be fully developed
   • Balance teaching with practical application
   • Make it feel like expert guidance, not AI filler

5. FORMATTING:
   • Use clear paragraph breaks
   • Organize with subheadings from the subsection list
   • Include bullet points for lists
   • Add bold text for key concepts (use **text** for bold)
   • Start directly with content (no meta-commentary)

Write the complete chapter now following ALL guidelines above:"""

        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        return ContentGenerationResponse(content=response.strip())
        
    except Exception as e:
        logger.error(f"Error generating content: {str(e)}")
        raise HTTPException(500, f"Failed to generate content: {str(e)}")


@api_router.post("/generate-cover", response_model=CoverGenerationResponse)
async def generate_cover_image(request: CoverGenerationRequest):
    """Generate cover image using Nano Banana (Gemini image generation)"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"cover-{request.title[:20]}",
            system_message="You are an expert book cover designer."
        )
        chat.with_model("gemini", "gemini-3-pro-image-preview").with_params(modalities=["image", "text"])
        
        # Build the prompt
        base_prompt = f"""Create a professional, eye-catching ebook cover image with text overlay.

Title: {request.title}
Subtitle: {request.subtitle}

Design requirements:
- Professional and modern design
- Suitable for KDP ebook cover
- Eye-catching and marketable
- Clear focal point
- High contrast for thumbnail readability
- Include the title "{request.title}" prominently at the top or center
- Include the subtitle "{request.subtitle}" below the title if provided
- Use readable, professional fonts
- Ensure text is clearly visible against the background"""

        if request.custom_prompt:
            base_prompt += f"\n\nAdditional style guidance: {request.custom_prompt}"
        
        msg = UserMessage(text=base_prompt)
        text_response, images = await chat.send_message_multimodal_response(msg)
        
        if not images or len(images) == 0:
            raise HTTPException(500, "No image generated")
        
        # Return the first generated image
        image_data = images[0]
        
        return CoverGenerationResponse(
            image_base64=image_data['data'],
            mime_type=image_data.get('mime_type', 'image/png')
        )
        
    except Exception as e:
        logger.error(f"Error generating cover: {str(e)}")
        raise HTTPException(500, f"Failed to generate cover: {str(e)}")


@api_router.post("/expand-content", response_model=ContentExpansionResponse)
async def expand_or_rephrase_content(request: ContentExpansionRequest):
    """Expand, rephrase, or improve user-provided content"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"expand-{request.operation}",
            system_message="You are an expert editor helping authors improve their writing."
        )
        chat.with_model("openai", "gpt-4o-mini").with_params()
        
        prompts = {
            "expand": f"""Expand the following content while maintaining its core message and style.
Make it more detailed, add examples, and elaborate on key points.
Aim to roughly double the length while keeping it engaging.

Original content:
{request.content}

Expanded version:""",
            
            "rephrase": f"""Rephrase the following content to improve clarity and flow.
Keep the same meaning and length, but make it more engaging and professional.
Fix any awkward phrasing while maintaining the author's voice.

Original content:
{request.content}

Rephrased version:""",
            
            "improve": f"""Improve the following content by:
- Enhancing clarity and readability
- Strengthening weak points
- Adding relevant details where needed
- Improving sentence structure and flow
- Maintaining the author's voice

Original content:
{request.content}

Improved version:"""
        }
        
        prompt = prompts.get(request.operation, prompts["expand"])
        msg = UserMessage(text=prompt)
        response = await chat.send_message(msg)
        
        original_length = len(request.content.split())
        new_length = len(response.strip().split())
        
        return ContentExpansionResponse(
            content=response.strip(),
            original_length=original_length,
            new_length=new_length
        )
        
    except Exception as e:
        logger.error(f"Error expanding content: {str(e)}")
        raise HTTPException(500, f"Failed to expand content: {str(e)}")


@api_router.post("/generate-cover-variations", response_model=CoverVariationsResponse)
async def generate_cover_variations(request: CoverVariationsRequest):
    """Generate multiple cover variations with different styles"""
    try:
        variations = []
        
        # Default style prompts if none provided
        default_styles = [
            "Modern minimalist design with bold typography",
            "Professional business style with clean lines",
            "Creative artistic design with vibrant colors"
        ]
        
        style_prompts = request.style_prompts if request.style_prompts else default_styles[:request.num_variations]
        
        for idx, style in enumerate(style_prompts[:request.num_variations]):
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"cover-var-{idx}",
                system_message="You are an expert book cover designer."
            )
            chat.with_model("gemini", "gemini-3-pro-image-preview").with_params(modalities=["image", "text"])
            
            prompt = f"""Create a professional, eye-catching ebook cover image with text overlay.

Title: {request.title}
Subtitle: {request.subtitle}

Style: {style}

Design requirements:
- Professional and modern design
- Suitable for KDP ebook cover
- Eye-catching and marketable
- Clear focal point
- High contrast for thumbnail readability
- Include the title "{request.title}" prominently
- Include the subtitle "{request.subtitle}" if provided
- Use readable, professional fonts
- Ensure text is clearly visible against the background"""
            
            msg = UserMessage(text=prompt)
            text_response, images = await chat.send_message_multimodal_response(msg)
            
            if images and len(images) > 0:
                variations.append({
                    "style": style,
                    "image_base64": images[0]['data'],
                    "mime_type": images[0].get('mime_type', 'image/jpeg'),
                    "variation_number": idx + 1
                })
        
        if not variations:
            raise HTTPException(500, "No cover variations generated")
        
        return CoverVariationsResponse(variations=variations)
        
    except Exception as e:
        logger.error(f"Error generating cover variations: {str(e)}")
        raise HTTPException(500, f"Failed to generate cover variations: {str(e)}")

    """Generate cover image using Nano Banana (Gemini image generation)"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"cover-{request.title[:20]}",
            system_message="You are an expert book cover designer."
        )
        chat.with_model("gemini", "gemini-3-pro-image-preview").with_params(modalities=["image", "text"])
        
        # Build the prompt
        base_prompt = f"""Create a professional, eye-catching ebook cover image with text overlay.

Title: {request.title}
Subtitle: {request.subtitle}

Design requirements:
- Professional and modern design
- Suitable for KDP ebook cover
- Eye-catching and marketable
- Clear focal point
- High contrast for thumbnail readability
- Include the title "{request.title}" prominently at the top or center
- Include the subtitle "{request.subtitle}" below the title if provided
- Use readable, professional fonts
- Ensure text is clearly visible against the background"""

        if request.custom_prompt:
            base_prompt += f"\n\nAdditional style guidance: {request.custom_prompt}"
        
        msg = UserMessage(text=base_prompt)
        text_response, images = await chat.send_message_multimodal_response(msg)
        
        if not images or len(images) == 0:
            raise HTTPException(500, "No image generated")
        
        # Return the first generated image
        image_data = images[0]
        
        return CoverGenerationResponse(
            image_base64=image_data['data'],
            mime_type=image_data.get('mime_type', 'image/png')
        )
        
    except Exception as e:
        logger.error(f"Error generating cover: {str(e)}")
        raise HTTPException(500, f"Failed to generate cover: {str(e)}")


# Health check endpoint
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "KDP Ebook Generator API"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
