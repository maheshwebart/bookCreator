import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { aiService } from '../services/aiService';
import { generateEPUB, generatePDF } from '../utils/epubGenerator';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  ArrowLeft, 
  Download, 
  Loader2, 
  Sparkles,
  FileText,
  Image as ImageIcon,
  BookOpen
} from 'lucide-react';

const ProjectView = () => {
  const { projectId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Cover design state
  const [coverTitle, setCoverTitle] = useState('');
  const [coverSubtitle, setCoverSubtitle] = useState('');
  const [coverPrompt, setCoverPrompt] = useState('');
  const [coverImage, setCoverImage] = useState(null);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const projectData = await firestoreService.getProject(projectId);
      
      if (!projectData) {
        setError('Project not found');
        return;
      }
      
      if (projectData.userId !== currentUser.uid) {
        setError('Unauthorized');
        return;
      }
      
      setProject(projectData);
      
      // Initialize cover data
      if (projectData.coverData) {
        setCoverTitle(projectData.coverData.title || '');
        setCoverSubtitle(projectData.coverData.subtitle || '');
        setCoverPrompt(projectData.coverData.customPrompt || '');
        setCoverImage(projectData.coverData.imageUrl || null);
      } else {
        setCoverTitle(projectData.selectedTopic || '');
        setCoverSubtitle('');
      }
    } catch (err) {
      setError('Failed to load project');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCover = async () => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      
      const { imageBase64, mimeType } = await aiService.generateCover(
        coverTitle,
        coverSubtitle,
        coverPrompt
      );
      
      const imageDataUrl = `data:${mimeType};base64,${imageBase64}`;
      setCoverImage(imageDataUrl);
      
      // Update project in Firestore
      await firestoreService.updateProject(projectId, {
        coverData: {
          title: coverTitle,
          subtitle: coverSubtitle,
          customPrompt: coverPrompt,
          imageUrl: imageDataUrl
        }
      });
      
      setSuccess('Cover generated successfully!');
    } catch (err) {
      setError('Failed to generate cover. Please try again.');
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportEPUB = () => {
    if (!project) return;
    
    try {
      // Create a simple EPUB-like structure (simplified for demo)
      let content = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      content += `<!DOCTYPE html>\n`;
      content += `<html xmlns="http://www.w3.org/1999/xhtml">\n`;
      content += `<head>\n`;
      content += `  <title>${project.selectedTopic}</title>\n`;
      content += `  <meta charset="UTF-8" />\n`;
      content += `</head>\n`;
      content += `<body>\n`;
      content += `  <h1>${project.selectedTopic}</h1>\n`;
      
      // Add chapters
      project.chapters.forEach((chapter, index) => {
        content += `  <h2>Chapter ${index + 1}: ${chapter.title}</h2>\n`;
        content += `  <div>${chapter.content.replace(/\n/g, '<br/>')}</div>\n`;
      });
      
      content += `</body>\n`;
      content += `</html>`;
      
      // Create and download file
      const blob = new Blob([content], { type: 'application/epub+zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.selectedTopic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.epub`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setSuccess('EPUB exported successfully!');
    } catch (err) {
      setError('Failed to export EPUB');
      console.error(err);
    }
  };

  const handleExportPDF = () => {
    if (!project) return;
    
    try {
      // Create a printable HTML version
      let content = `<!DOCTYPE html>\n`;
      content += `<html>\n`;
      content += `<head>\n`;
      content += `  <meta charset="UTF-8">\n`;
      content += `  <title>${project.selectedTopic}</title>\n`;
      content += `  <style>\n`;
      content += `    body { font-family: Georgia, serif; line-height: 1.6; max-width: 6in; margin: 0 auto; padding: 1in; }\n`;
      content += `    h1 { page-break-before: always; text-align: center; margin-top: 2in; }\n`;
      content += `    h2 { page-break-before: always; margin-top: 1in; }\n`;
      content += `    p { text-align: justify; margin: 1em 0; }\n`;
      content += `    @page { size: 6in 9in; margin: 0.75in; }\n`;
      content += `  </style>\n`;
      content += `</head>\n`;
      content += `<body>\n`;
      content += `  <h1>${project.selectedTopic}</h1>\n`;
      
      // Add chapters
      project.chapters.forEach((chapter, index) => {
        content += `  <h2>Chapter ${index + 1}<br/>${chapter.title}</h2>\n`;
        const paragraphs = chapter.content.split('\n\n');
        paragraphs.forEach(para => {
          if (para.trim()) {
            content += `  <p>${para.trim()}</p>\n`;
          }
        });
      });
      
      content += `</body>\n`;
      content += `</html>`;
      
      // Create and download file
      const blob = new Blob([content], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.selectedTopic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_manuscript.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setSuccess('Manuscript HTML exported! Open in browser and print to PDF.');
    } catch (err) {
      setError('Failed to export manuscript');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Project not found</h2>
          <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                data-testid="back-to-dashboard"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleExportEPUB}
                data-testid="export-epub-button"
              >
                <Download className="h-4 w-4 mr-2" />
                Export EPUB
              </Button>
              <Button
                onClick={handleExportPDF}
                data-testid="export-pdf-button"
              >
                <Download className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {success && (
          <Alert className="mb-4 border-green-500 bg-green-50">
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.selectedTopic}</h1>
          <p className="text-gray-600">{project.chapters?.length || 0} chapters</p>
        </div>

        <Tabs defaultValue="manuscript" className="space-y-6">
          <TabsList>
            <TabsTrigger value="manuscript" data-testid="manuscript-tab">
              <FileText className="h-4 w-4 mr-2" />
              Manuscript
            </TabsTrigger>
            <TabsTrigger value="cover" data-testid="cover-tab">
              <ImageIcon className="h-4 w-4 mr-2" />
              Cover Design
            </TabsTrigger>
          </TabsList>

          {/* Manuscript Tab */}
          <TabsContent value="manuscript" data-testid="manuscript-content">
            <Card>
              <CardHeader>
                <CardTitle>Manuscript Preview</CardTitle>
                <CardDescription>
                  Review your complete ebook manuscript
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {project.chapters?.map((chapter, index) => (
                  <div key={chapter.id} className="border-b pb-6 last:border-b-0">
                    <h2 className="text-2xl font-bold mb-4">
                      Chapter {index + 1}: {chapter.title}
                    </h2>
                    <div className="prose max-w-none">
                      {chapter.content.split('\n\n').map((para, pIndex) => (
                        para.trim() && <p key={pIndex} className="mb-4">{para}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cover Design Tab */}
          <TabsContent value="cover" data-testid="cover-content">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Cover Generator */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Sparkles className="h-5 w-5 mr-2 text-indigo-600" />
                    Generate Cover
                  </CardTitle>
                  <CardDescription>
                    Create a professional cover for your ebook
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="coverTitle">Title</Label>
                    <Input
                      id="coverTitle"
                      value={coverTitle}
                      onChange={(e) => setCoverTitle(e.target.value)}
                      placeholder="Your Book Title"
                      data-testid="cover-title-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="coverSubtitle">Subtitle (Optional)</Label>
                    <Input
                      id="coverSubtitle"
                      value={coverSubtitle}
                      onChange={(e) => setCoverSubtitle(e.target.value)}
                      placeholder="An engaging subtitle"
                      data-testid="cover-subtitle-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="coverPrompt">Custom Style Prompt (Optional)</Label>
                    <Textarea
                      id="coverPrompt"
                      value={coverPrompt}
                      onChange={(e) => setCoverPrompt(e.target.value)}
                      placeholder="e.g., Modern minimalist design with tech elements, blue color scheme"
                      rows={3}
                      data-testid="cover-prompt-input"
                    />
                  </div>
                  <Button
                    onClick={handleGenerateCover}
                    disabled={actionLoading || !coverTitle}
                    className="w-full"
                    data-testid="generate-cover-button"
                  >
                    {actionLoading ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles className="mr-2 h-4 w-4" /> Generate Cover</>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Cover Preview */}
              <Card>
                <CardHeader>
                  <CardTitle>Cover Preview</CardTitle>
                  <CardDescription>
                    Your generated cover will appear here
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {coverImage ? (
                    <div className="space-y-4">
                      <div className="relative aspect-[2/3] bg-gray-100 rounded-lg overflow-hidden shadow-lg">
                        <img
                          src={coverImage}
                          alt="Book Cover"
                          className="w-full h-full object-cover"
                          data-testid="cover-image-preview"
                        />
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          const a = document.createElement('a');
                          a.href = coverImage;
                          a.download = `${coverTitle.replace(/[^a-z0-9]/gi, '_')}_cover.png`;
                          a.click();
                        }}
                        data-testid="download-cover-button"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download Cover
                      </Button>
                    </div>
                  ) : (
                    <div className="aspect-[2/3] bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                      <div className="text-center">
                        <BookOpen className="h-12 w-12 mx-auto mb-2" />
                        <p className="text-sm">No cover generated yet</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ProjectView;