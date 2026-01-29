import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { v4 as uuidv4 } from 'uuid';

export const firestoreService = {
  // Create a new project
  createProject: async (userId, projectData) => {
    const projectId = uuidv4();
    const project = {
      id: projectId,
      userId,
      ...projectData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'draft'
    };

    await setDoc(doc(db, 'projects', projectId), project);
    return project;
  },

  // Get a specific project
  getProject: async (projectId) => {
    const projectDoc = await getDoc(doc(db, 'projects', projectId));
    if (projectDoc.exists()) {
      return projectDoc.data();
    }
    return null;
  },

  // Get all projects for a user
  getUserProjects: async (userId) => {
    const q = query(
      collection(db, 'projects'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data());
  },

  // Update a project
  updateProject: async (projectId, updates) => {
    const projectRef = doc(db, 'projects', projectId);
    await updateDoc(projectRef, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  },

  // Delete a project
  deleteProject: async (projectId) => {
    await deleteDoc(doc(db, 'projects', projectId));
  },

  // Update project status
  updateProjectStatus: async (projectId, status) => {
    await updateDoc(doc(db, 'projects', projectId), {
      status,
      updatedAt: new Date().toISOString()
    });
  }
};