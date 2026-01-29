import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { firestoreService } from '../services/firestoreService';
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
  Check, 
  Sparkles,
  Edit,
  Save
} from 'lucide-react';

const CreateEbook = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  // Wizard state
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Project data
  const [originalTopic, setOriginalTopic] = useState('');
  const [topicVariations, setTopicVariations] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [numChapters, setNumChapters] = useState(7);
  const [headlines, setHeadlines] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);

  const totalSteps = 6;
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
      
      // Generate TOC for first chapter
      const chaptersData = [];
      for (let i = 0; i < headlines.length; i++) {
        const subsections = await aiService.generateTOC(selectedTopic, headlines[i]);
        chaptersData.push({
          id: `chapter-${i + 1}`,
          title: headlines[i],
          order: i + 1,
          subsections: subsections.map((sub, idx) => ({
            id: `sub-${i + 1}-${idx + 1}`,
            title: sub,
            content: ''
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

  // Step 4: Edit TOC
  const handleSubsectionEdit = (chapterIndex, subsectionIndex, value) => {
    const updated = [...chapters];
    updated[chapterIndex].subsections[subsectionIndex].title = value;
    setChapters(updated);
  };

  const handleTOCConfirm = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Generate content for all chapters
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

  const handleSaveProject = async () => {
    try {
      setLoading(true);
      setError('');
      
      const projectData = {
        originalTopic,
        topicVariations,
        selectedTopic,
        chapters,
        coverData: null,
        status: 'draft'
      };
      
      const project = await firestoreService.createProject(currentUser.uid, projectData);
      navigate(`/project/${project.id}`);
    } catch (err) {
      setError('Failed to save project. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                data-testid="back-to-dashboard-button"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="border-l pl-3">
                <h1 className="text-xl font-bold text-gray-900">Create New Ebook</h1>
                <p className="text-sm text-gray-500">Step {step} of {totalSteps}</p>
              </div>
            </div>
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
                Enter a broad topic and AI will help you refine it into a focused ebook concept
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="topic">Ebook Topic</Label>
                <Input
                  id="topic"
                  placeholder="e.g., AI for business, Healthy cooking, Digital marketing"
                  value={originalTopic}
                  onChange={(e) => setOriginalTopic(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleTopicSubmit()}
                  data-testid="topic-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chapters">Number of Chapters (5-10)</Label>
                <Input
                  id="chapters"
                  type="number"
                  min="5"
                  max="10"
                  value={numChapters}
                  onChange={(e) => setNumChapters(parseInt(e.target.value) || 7)}
                  data-testid="num-chapters-input"
                />
              </div>
              <Button
                onClick={handleTopicSubmit}
                disabled={loading || !originalTopic.trim()}
                className="w-full"
                data-testid="generate-variations-button"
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
              <CardDescription>
                Select the topic variation that best fits your vision
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {topicVariations.map((variation, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="w-full text-left h-auto py-4 px-4 justify-start hover:border-indigo-600 hover:bg-indigo-50"
                  onClick={() => handleTopicSelection(variation)}
                  disabled={loading}
                  data-testid={`topic-variation-${index}`}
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
              <CardDescription>
                Review and edit the chapter titles. These will structure your ebook.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {headlines.map((headline, index) => (
                <div key={index} className="space-y-2">
                  <Label htmlFor={`headline-${index}`}>Chapter {index + 1}</Label>
                  <Input
                    id={`headline-${index}`}
                    value={headline}
                    onChange={(e) => handleHeadlineEdit(index, e.target.value)}
                    data-testid={`headline-input-${index}`}
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="flex-1"
                  data-testid="back-button"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={handleHeadlinesConfirm}
                  disabled={loading}
                  className="flex-1"
                  data-testid="confirm-headlines-button"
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

        {/* Step 4: Edit TOC */}
        {step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Edit className="h-5 w-5 mr-2 text-indigo-600" />
                Edit Table of Contents
              </CardTitle>
              <CardDescription>
                Review and edit the subsections for each chapter
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {chapters.map((chapter, chapterIndex) => (
                <div key={chapter.id} className="space-y-3 p-4 border rounded-lg">
                  <h3 className="font-medium text-gray-900">
                    Chapter {chapter.order}: {chapter.title}
                  </h3>
                  {chapter.subsections.map((subsection, subIndex) => (
                    <div key={subsection.id} className="space-y-1 ml-4">
                      <Label htmlFor={`sub-${chapterIndex}-${subIndex}`} className="text-xs">
                        Subsection {subIndex + 1}
                      </Label>
                      <Input
                        id={`sub-${chapterIndex}-${subIndex}`}
                        value={subsection.title}
                        onChange={(e) => handleSubsectionEdit(chapterIndex, subIndex, e.target.value)}
                        className="text-sm"
                        data-testid={`subsection-input-${chapterIndex}-${subIndex}`}
                      />
                    </div>
                  ))}
                </div>
              ))}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  className="flex-1"
                  data-testid="back-to-headlines-button"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={handleTOCConfirm}
                  disabled={loading}
                  className="flex-1"
                  data-testid="generate-content-button"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating content...</>
                  ) : (
                    <>Generate Content <ArrowRight className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Edit Content */}
        {step === 5 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Edit className="h-5 w-5 mr-2 text-indigo-600" />
                Edit Chapter Content
              </CardTitle>
              <CardDescription>
                Review and edit the generated content for each chapter
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Chapter Navigation */}
              <div className="flex items-center justify-between border-b pb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentChapterIndex(Math.max(0, currentChapterIndex - 1))}
                  disabled={currentChapterIndex === 0}
                  data-testid="prev-chapter-button"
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
                  data-testid="next-chapter-button"
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>

              {/* Current Chapter Content */}
              {chapters[currentChapterIndex] && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {chapters[currentChapterIndex].title}
                  </h3>
                  <Textarea
                    value={chapters[currentChapterIndex].content}
                    onChange={(e) => handleContentEdit(currentChapterIndex, e.target.value)}
                    rows={15}
                    className="font-mono text-sm"
                    data-testid={`chapter-content-${currentChapterIndex}`}
                  />
                  <p className="text-xs text-gray-500">
                    Word count: {chapters[currentChapterIndex].content.split(/\s+/).length}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(4)}
                  className="flex-1"
                  data-testid="back-to-toc-button"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={handleSaveProject}
                  disabled={loading}
                  className="flex-1"
                  data-testid="save-project-button"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                  ) : (
                    <><Save className="mr-2 h-4 w-4" /> Save Project</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default CreateEbook;
