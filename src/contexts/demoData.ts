
import type { User, Course } from './types';

export const createDemoUsers = (): User[] => {
  const adminUser: User = {
    id: '1',
    name: 'Administrator',
    email: 'admin@lms.edu',
    role: 'admin',
    enrolledCourses: [],
    createdAt: new Date(),
  };

  const instructor1: User = {
    id: '2',
    name: 'Dr. María García',
    email: 'maria.garcia@lms.edu',
    role: 'instructor',
    enrolledCourses: [],
    createdAt: new Date(),
  };

  const instructor2: User = {
    id: '3',
    name: 'Prof. Juan Martínez',
    email: 'juan.martinez@lms.edu',
    role: 'instructor',
    enrolledCourses: [],
    createdAt: new Date(),
  };

  const student1: User = {
    id: '4',
    name: 'Ana López',
    email: 'ana.lopez@estudiante.edu',
    role: 'student',
    enrolledCourses: ['1', '2'],
    createdAt: new Date(),
  };

  const student2: User = {
    id: '5',
    name: 'Carlos Rodríguez',
    email: 'carlos.rodriguez@estudiante.edu',
    role: 'student',
    enrolledCourses: ['1'],
    createdAt: new Date(),
  };

  return [adminUser, instructor1, instructor2, student1, student2];
};

export const createDemoCourses = (): Course[] => {
  return [
    {
      id: '1',
      title: 'Introducción a la Programación',
      description: 'Aprende los fundamentos de la programación con JavaScript',
      instructor: '2',
      instructorName: 'Dr. María García',
      duration: '8 semanas',
      category: 'Programación',
      students: ['4', '5'],
      passingGrade: 70,
      modules: [
        {
          id: '1',
          title: 'Fundamentos de JavaScript',
          description: 'Conceptos básicos de programación',
          order: 1,
          lessons: [
            {
              id: '1',
              title: 'Variables y Tipos de Datos',
              description: 'Introducción a variables y tipos de datos en JavaScript',
              type: 'text',
              content: 'Contenido de la lección sobre variables...',
              duration: '45 min',
              order: 1,
            },
            {
              id: '2',
              title: 'Funciones',
              description: 'Cómo crear y usar funciones en JavaScript',
              type: 'text',
              content: 'Contenido de la lección sobre funciones...',
              duration: '60 min',
              order: 2,
            },
          ],
          exams: [
            {
              id: '1',
              title: 'Examen: Fundamentos',
              description: 'Evaluación de conceptos básicos',
              duration: '30 min',
              order: 1,
              questions: [
                {
                  id: '1',
                  question: '¿Qué es una variable?',
                  type: 'multiple_choice',
                  options: ['Un contenedor de datos', 'Una función', 'Un objeto'],
                  correctAnswer: 'Un contenedor de datos',
                  points: 10,
                  order: 1,
                }
              ],
            }
          ],
          liveClasses: [],
        }
      ],
      createdAt: new Date(),
      published: true,
    },
    {
      id: '2',
      title: 'Matemáticas Avanzadas',
      description: 'Cálculo diferencial e integral aplicado',
      instructor: '3',
      instructorName: 'Prof. Juan Martínez',
      duration: '12 semanas',
      category: 'Matemáticas',
      students: ['4'],
      passingGrade: 75,
      modules: [
        {
          id: '2',
          title: 'Cálculo Diferencial',
          description: 'Fundamentos del cálculo diferencial',
          order: 1,
          lessons: [
            {
              id: '3',
              title: 'Límites y Continuidad',
              description: 'Fundamentos del cálculo diferencial',
              type: 'text',
              content: 'Contenido de la lección sobre límites...',
              duration: '90 min',
              order: 1,
            },
          ],
          exams: [],
          liveClasses: [],
        }
      ],
      createdAt: new Date(),
      published: true,
    },
  ];
};
