import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const aiService = {
  // Generate topic variations from a broad topic
  generateTopicVariations: async (topic) => {
    try {
      const response = await axios.post(`${API}/generate-topics`, { topic });
      return response.data.variations;
    } catch (error) {
      console.error('Error generating topics:', error);
      throw error;
    }
  },

  // Generate chapter headlines
  generateHeadlines: async (topic, numChapters = 7) => {
    try {
      const response = await axios.post(`${API}/generate-headlines`, {
        topic,
        num_chapters: numChapters
      });
      return response.data.headlines;
    } catch (error) {
      console.error('Error generating headlines:', error);
      throw error;
    }
  },

  // Generate TOC (subsections) for a chapter
  generateTOC: async (topic, chapterTitle) => {
    try {
      const response = await axios.post(`${API}/generate-toc`, {
        topic,
        chapter_title: chapterTitle
      });
      return response.data.subsections;
    } catch (error) {
      console.error('Error generating TOC:', error);
      throw error;
    }
  },

  // Generate content for a chapter
  generateContent: async (topic, chapterTitle, subsections) => {
    try {
      const response = await axios.post(`${API}/generate-content`, {
        topic,
        chapter_title: chapterTitle,
        subsections
      });
      return response.data.content;
    } catch (error) {
      console.error('Error generating content:', error);
      throw error;
    }
  },

  // Expand, rephrase, or improve content
  expandContent: async (content, operation = 'expand') => {
    try {
      const response = await axios.post(`${API}/expand-content`, {
        content,
        operation // expand, rephrase, improve
      });
      return response.data;
    } catch (error) {
      console.error('Error expanding content:', error);
      throw error;
    }
  },

  // Generate cover image
  generateCover: async (title, subtitle, customPrompt = '') => {
    try {
      const response = await axios.post(`${API}/generate-cover`, {
        title,
        subtitle,
        custom_prompt: customPrompt
      });
      return {
        imageBase64: response.data.image_base64,
        mimeType: response.data.mime_type
      };
    } catch (error) {
      console.error('Error generating cover:', error);
      throw error;
    }
  },

  // Generate book framework
  generateFramework: async (topic, bookTitle) => {
    try {
      const response = await axios.post(`${API}/generate-framework`, {
        topic,
        book_title: bookTitle
      });
      return response.data;
    } catch (error) {
      console.error('Error generating framework:', error);
      throw error;
    }
  },

  // Generate multiple cover variations
  generateCoverVariations: async (title, subtitle, numVariations = 3, stylePrompts = []) => {
    try {
      const response = await axios.post(`${API}/generate-cover-variations`, {
        title,
        subtitle,
        num_variations: numVariations,
        style_prompts: stylePrompts
      });
      return response.data.variations;
    } catch (error) {
      console.error('Error generating cover variations:', error);
      throw error;
    }
  }
};