import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiService } from '../services/aiService';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Progress } from '../components/ui/progress';
import { 
  BookOpen, 
  ArrowRight, 
  ArrowLeft, 
  Loader2, 
  Sparkles,
  Edit,
  Download,
  Home
} from 'lucide-react';

const DemoMode = () => {
  const navigate = useNavigate();
  
  // Wizard state
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Project data
  const [originalTopic, setOriginalTopic] = useState('');
  const [topicVariations, setTopicVariations] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [numChapters, setNumChapters] = useState(5);
  const [headlines, setHeadlines] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [coverImage, setCoverImage] = useState(null);
  const [coverTitle, setCoverTitle] = useState('');
  const [coverSubtitle, setCoverSubtitle] = useState('');

  const totalSteps = 7;
  const progress = (step / totalSteps) * 100;

  // Step 1: Enter broad topic
  const handleTopicSubmit = async () => {
    if (!originalTopic.trim()) {
      setError('Please enter a topic');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      const variations = await aiService.generateTopicVariations(originalTopic);
      setTopicVariations(variations);
      setStep(2);
    } catch (err) {
      setError('Failed to generate topic variations. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Select topic variation
  const handleTopicSelection = async (topic) => {
    setSelectedTopic(topic);
    setCoverTitle(topic);
    
    try {
      setLoading(true);
      setError('');
      const generatedHeadlines = await aiService.generateHeadlines(topic, numChapters);
      setHeadlines(generatedHeadlines);
      setStep(3);
    } catch (err) {
      setError('Failed to generate chapter headlines. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Edit headlines
  const handleHeadlineEdit = (index, value) => {
    const updated = [...headlines];
    updated[index] = value;
    setHeadlines(updated);
  };

  const handleHeadlinesConfirm = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Generate TOC for all chapters
      const chaptersData = [];
      for (let i = 0; i < headlines.length; i++) {
        const subsections = await aiService.generateTOC(selectedTopic, headlines[i]);
        chaptersData.push({
          id: `chapter-${i + 1}`,
          title: headlines[i],
          order: i + 1,
          subsections: subsections.map((sub, idx) => ({
            id: `sub-${i + 1}-${idx + 1}`,
            title: sub
          })),
          content: '',
          edited: false
        });
      }
      
      setChapters(chaptersData);
      setStep(4);
    } catch (err) {
      setError('Failed to generate table of contents. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Generate content
  const handleGenerateContent = async () => {
    try {
      setLoading(true);
      setError('');
      
      const updatedChapters = [];
      for (const chapter of chapters) {
        const subsectionTitles = chapter.subsections.map(sub => sub.title);
        const content = await aiService.generateContent(
          selectedTopic,
          chapter.title,
          subsectionTitles
        );
        updatedChapters.push({
          ...chapter,
          content
        });
      }
      
      setChapters(updatedChapters);
      setStep(5);
    } catch (err) {
      setError('Failed to generate content. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Step 5: Edit content
  const handleContentEdit = (chapterIndex, value) => {
    const updated = [...chapters];
    updated[chapterIndex].content = value;
    updated[chapterIndex].edited = true;
    setChapters(updated);
  };

  // Step 6: Generate cover
  const handleGenerateCover = async () => {
    try {
      setLoading(true);
      setError('');
      
      const { imageBase64, mimeType } = await aiService.generateCover(
        coverTitle,
        coverSubtitle,
        ''
      );
      
      const imageDataUrl = `data:${mimeType};base64,${imageBase64}`;
      setCoverImage(imageDataUrl);
      setStep(6);
    } catch (err) {
      setError('Failed to generate cover. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Export EPUB
  const handleExportEPUB = () => {
    try {
      let content = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      content += `<!DOCTYPE html>\n`;
      content += `<html xmlns="http://www.w3.org/1999/xhtml">\n`;
      content += `<head>\n`;
      content += `  <title>${selectedTopic}</title>\n`;
      content += `  <meta charset="UTF-8" />\n`;
      content += `</head>\n`;
      content += `<body>\n`;
      content += `  <h1>${selectedTopic}</h1>\n`;
      
      chapters.forEach((chapter, index) => {
        content += `  <h2>Chapter ${index + 1}: ${chapter.title}</h2>\n`;
        content += `  <div>${chapter.content.replace(/\n/g, '<br/>')}</div>\n`;
      });
      
      content += `</body>\n`;
      content += `</html>`;
      
      const blob = new Blob([content], { type: 'application/epub+zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedTopic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.epub`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setStep(7);
    } catch (err) {
      setError('Failed to export EPUB');
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-600 rounded-lg">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">KDP Ebook Generator - DEMO MODE</h1>
                <p className="text-sm text-gray-500">Try all features without login • Step {step} of {totalSteps}</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate('/login')}
              data-testid="go-to-login"
            >
              <Home className="h-4 w-4 mr-2" />
              Login
            </Button>
          </div>
          <Progress value={progress} className="mt-4" />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Step 1: Enter Topic */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Sparkles className="h-5 w-5 mr-2 text-indigo-600" />
                What's your ebook about?
              </CardTitle>
              <CardDescription>
                Enter a broad topic and AI will help you refine it (DEMO MODE - No login required!)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="topic">Ebook Topic</Label>
                <Input
                  id="topic"
                  placeholder="e.g., Healthy cooking, Digital marketing, AI for business"
                  value={originalTopic}
                  onChange={(e) => setOriginalTopic(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleTopicSubmit()}
                  data-testid="demo-topic-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chapters">Number of Chapters (3-7 for demo)</Label>
                <Input
                  id="chapters"
                  type="number"
                  min="3"
                  max="7"
                  value={numChapters}
                  onChange={(e) => setNumChapters(Math.min(7, Math.max(3, parseInt(e.target.value) || 5)))}
                  data-testid="demo-num-chapters"
                />
              </div>
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertDescription>
                  ⚡ <strong>Demo Mode:</strong> Limited to 3-7 chapters. Create a free account for full access!
                </AlertDescription>
              </Alert>
              <Button
                onClick={handleTopicSubmit}
                disabled={loading || !originalTopic.trim()}
                className="w-full"
                data-testid="demo-generate-button"
              >
                {loading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating variations...</>
                ) : (
                  <>Generate Topic Variations <ArrowRight className="ml-2 h-4 w-4" /></>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Select Topic Variation */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Ebook Focus</CardTitle>
              <CardDescription>Select the topic variation that best fits your vision</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {topicVariations.map((variation, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="w-full text-left h-auto py-4 px-4 justify-start hover:border-indigo-600 hover:bg-indigo-50"
                  onClick={() => handleTopicSelection(variation)}
                  disabled={loading}
                  data-testid={`demo-variation-${index}`}
                >
                  <div className="flex items-start w-full">
                    <div className="flex-shrink-0 mt-0.5">
                      <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center">
                        <span className="text-sm font-medium text-indigo-600">{index + 1}</span>
                      </div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">{variation}</p>
                    </div>
                  </div>
                </Button>
              ))}
              {loading && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                  <span className="ml-2 text-sm text-gray-600">Generating chapter headlines...</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Edit Headlines */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Edit className="h-5 w-5 mr-2 text-indigo-600" />
                Edit Chapter Headlines
              </CardTitle>
              <CardDescription>Review and edit the chapter titles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {headlines.map((headline, index) => (
                <div key={index} className="space-y-2">
                  <Label htmlFor={`headline-${index}`}>Chapter {index + 1}</Label>
                  <Input
                    id={`headline-${index}`}
                    value={headline}
                    onChange={(e) => handleHeadlineEdit(index, e.target.value)}
                    data-testid={`demo-headline-${index}`}
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="flex-1"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={handleHeadlinesConfirm}
                  disabled={loading}
                  className="flex-1"
                  data-testid="demo-confirm-headlines"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating TOC...</>
                  ) : (
                    <>Continue <ArrowRight className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Generate Content */}
        {step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Sparkles className="h-5 w-5 mr-2 text-indigo-600" />
                Ready to Generate Content
              </CardTitle>
              <CardDescription>
                AI will now write {numChapters} complete chapters (800-1200 words each)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                <h4 className="font-medium">Your Ebook Structure:</h4>
                {chapters.map((chapter, index) => (
                  <div key={chapter.id} className="text-sm text-gray-600">
                    <strong>Chapter {index + 1}:</strong> {chapter.title}
                    <div className="ml-4 text-xs">
                      {chapter.subsections.map((sub, subIdx) => (
                        <div key={sub.id}>• {sub.title}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <Alert className="bg-blue-50 border-blue-200">
                <AlertDescription>
                  ⏱️ This will take about 2-3 minutes. AI will generate ~{numChapters * 1000} words of content.
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  className="flex-1"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={handleGenerateContent}
                  disabled={loading}
                  className="flex-1"
                  data-testid="demo-generate-content"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating content...</>
                  ) : (
                    <>Generate All Content <Sparkles className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Review Content */}
        {step === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>Review Your Ebook Content</CardTitle>
              <CardDescription>
                Content generated! You can edit any chapter before creating the cover.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between border-b pb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentChapterIndex(Math.max(0, currentChapterIndex - 1))}
                  disabled={currentChapterIndex === 0}
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <span className="text-sm font-medium">
                  Chapter {currentChapterIndex + 1} of {chapters.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentChapterIndex(Math.min(chapters.length - 1, currentChapterIndex + 1))}
                  disabled={currentChapterIndex === chapters.length - 1}
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>

              {chapters[currentChapterIndex] && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {chapters[currentChapterIndex].title}
                  </h3>
                  <Textarea
                    value={chapters[currentChapterIndex].content}
                    onChange={(e) => handleContentEdit(currentChapterIndex, e.target.value)}
                    rows={12}
                    className="font-mono text-sm"
                    data-testid={`demo-content-${currentChapterIndex}`}
                  />
                  <p className="text-xs text-gray-500">
                    Word count: {chapters[currentChapterIndex].content.split(/\s+/).length}
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(4)}
                  className="flex-1"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={() => {
                    setCoverTitle(selectedTopic);
                    setCoverSubtitle('');
                    handleGenerateCover();
                  }}
                  disabled={loading}
                  className="flex-1"
                  data-testid="demo-create-cover"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating cover...</>
                  ) : (
                    <>Create Cover <ArrowRight className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 6: Cover Generated */}
        {step === 6 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Ebook Cover</CardTitle>
              <CardDescription>AI-generated professional cover for your ebook</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center">
                {coverImage && (
                  <div className="relative aspect-[2/3] w-64 bg-gray-100 rounded-lg overflow-hidden shadow-lg">
                    <img
                      src={coverImage}
                      alt="Book Cover"
                      className="w-full h-full object-cover"
                      data-testid="demo-cover-image"
                    />
                  </div>
                )}
              </div>
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  ✅ <strong>Your ebook is complete!</strong> Ready to download.
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(5)}
                  className="flex-1"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Content
                </Button>
                <Button
                  onClick={handleExportEPUB}
                  className="flex-1"
                  data-testid="demo-export-button"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download EPUB
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 7: Complete */}
        {step === 7 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-center">🎉 Demo Complete!</CardTitle>
              <CardDescription className="text-center">
                You've just created a complete ebook with AI
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-lg text-center">
                <h3 className="text-lg font-bold mb-2">What You Created:</h3>
                <div className="text-left max-w-md mx-auto space-y-2">
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">📚</span>
                    <span>{numChapters} chapters with AI-generated content</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">🎨</span>
                    <span>Professional cover design</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">📥</span>
                    <span>KDP-ready EPUB file</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">💰</span>
                    <span>Estimated cost: ~$0.15 (demo size)</span>
                  </div>
                </div>
              </div>
              
              <Alert className="bg-indigo-50 border-indigo-200">
                <AlertDescription>
                  <strong>Ready to create real ebooks?</strong><br/>
                  Sign up for a free account to unlock:
                  <ul className="list-disc ml-5 mt-2">
                    <li>Up to 10 chapters per ebook</li>
                    <li>Save unlimited projects</li>
                    <li>Export to PDF and EPUB</li>
                    <li>Regenerate specific chapters</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => window.location.reload()}
                  className="flex-1"
                >
                  Try Another Topic
                </Button>
                <Button
                  onClick={() => navigate('/signup')}
                  className="flex-1"
                  data-testid="demo-signup-button"
                >
                  Create Free Account
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default DemoMode;
