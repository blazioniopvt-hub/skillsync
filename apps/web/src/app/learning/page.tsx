'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import React, { useState, useEffect } from 'react';

import { useAuth } from '@/context/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { skillGraphApi, learningApi } from '@/lib/api';
import { Skill, LearningPlanResult } from '@/lib/api';
import { GapItemComponent } from '@/components/learning/GapItem';
import { LearningMilestoneComponent } from '@/components/learning/LearningMilestone';
import { LearningResourceCard } from '@/components/learning/LearningResourceCard';
import { ReadinessBadge } from '@/components/learning/ReadinessBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@skillsync/ui/components/Card';
import { Badge, Button, Input } from '@skillsync/ui';

export default function LearningPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [isLoadingSkills, setIsLoadingSkills] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [learningPlan, setLearningPlan] = useState<LearningPlanResult | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 20;

  const categories = [
    'PROGRAMMING',
    'DATA_SCIENCE',
    'DESIGN',
    'MARKETING',
    'PRODUCT',
    'MANAGEMENT',
    'SALES',
    'OPERATIONS',
    'FINANCE',
    'HR',
    'LEGAL',
    'OTHER',
  ];

  const fetchSkills = async () => {
    try {
      setIsLoadingSkills(true);
      const params: any = { limit: pageSize, offset: (currentPage - 1) * pageSize };
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (searchQuery) params.search = searchQuery;

      const res = await skillGraphApi.listSkills(params);
      setSkills(res.data.skills);
      setTotalPages(Math.ceil(res.data.total / pageSize));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load skills');
    } finally {
      setIsLoadingSkills(false);
    }
  };

  const fetchLearningPlan = async (skillId: string) => {
    try {
      setIsLoadingPlan(true);
      setError(null);
      const res = await learningApi.getPlan(skillId);
      setLearningPlan(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load learning plan');
      setLearningPlan(null);
    } finally {
      setIsLoadingPlan(false);
    }
  };

  const handleSelectSkill = (skill: Skill) => {
    setSelectedSkill(skill);
    fetchLearningPlan(skill.id);
  };

  const handleNavigateToSkill = (slug: string) => {
    router.push(`/learning/${slug}`);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchSkills();
    }
  }, [user, searchQuery, categoryFilter, currentPage]);

  const formatCategory = (cat: string) => cat.replace('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent"></div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Career Learning Paths & Gap Analysis</h1>
            <p className="text-sm text-gray-500">Analyze your prerequisite skill gaps and generate topological learning milestones</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Skill Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Select a Target Skill</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <form onSubmit={(e) => { e.preventDefault(); setCurrentPage(1); fetchSkills(); }} className="flex-1">
                <Input
                  placeholder="Search skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-md"
                />
              </form>
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); fetchSkills(); }}
                className="px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{formatCategory(cat)}</option>
                ))}
              </select>
            </div>

            {isLoadingSkills ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-600 border-t-transparent"></div>
              </div>
            ) : skills.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-lg font-medium mb-2">No skills found</p>
                <p className="text-sm">Try adjusting your search or filter</p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {skills.map((skill) => (
                    <Card
                      key={skill.id}
                      className={`cursor-pointer hover:shadow-md transition-shadow ${selectedSkill?.id === skill.id ? 'ring-2 ring-primary-500' : ''}`}
                      onClick={() => handleSelectSkill(skill)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-900 truncate">{skill.name}</h3>
                            <p className="text-sm text-gray-500 mt-1">{skill.category}</p>
                          </div>
                          <Badge variant="outline" className="capitalize flex-shrink-0">
                            {skill.demandLevel?.toLowerCase() || 'medium'} demand
                          </Badge>
                        </div>
                        {selectedSkill?.id === skill.id && (
                          <div className="mt-3 text-sm text-primary-600 font-medium">Selected</div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === 1}
                      onClick={() => { setCurrentPage(currentPage - 1); fetchSkills(); }}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === totalPages}
                      onClick={() => { setCurrentPage(currentPage + 1); fetchSkills(); }}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* Learning Plan Display */}
            {selectedSkill && (
              <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Learning Plan for {selectedSkill.name}
                  <Button variant="outline" size="sm" className="ml-4" onClick={() => handleNavigateToSkill(selectedSkill.slug)}>
                    View Full Page
                  </Button>
                </h3>

                {isLoadingPlan ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-600 border-t-transparent"></div>
                  </div>
                ) : learningPlan ? (
                  <div className="space-y-6">
                    {/* Readiness Badge */}
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <ReadinessBadge readiness={learningPlan.readiness} size="lg" />
                    </div>

                    {/* Gap Summary */}
                    <div className="grid gap-4 md:grid-cols-4">
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-3xl font-bold text-emerald-600">{learningPlan.knownCount}</p>
                          <p className="text-sm text-gray-500">Known</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-3xl font-bold text-yellow-600">{learningPlan.partialCount}</p>
                          <p className="text-sm text-gray-500">Partial</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-3xl font-bold text-red-600">{learningPlan.missingCount}</p>
                          <p className="text-sm text-gray-500">Missing</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <p className="text-3xl font-bold text-orange-600">{learningPlan.foundationRequiredCount}</p>
                          <p className="text-sm text-gray-500">Foundation Required</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Prioritized Gaps */}
                    {learningPlan.prioritizedGaps.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Prioritized Skill Gaps</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {learningPlan.prioritizedGaps.map((gap, index) => (
                              <GapItemComponent key={gap.skill.id} item={gap} index={index} />
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Learning Path */}
                    {learningPlan.learningPath.milestones.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Learning Path</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {learningPlan.learningPath.milestones.map((milestone) => (
                              <LearningMilestoneComponent key={milestone.skill.id} milestone={milestone} />
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Resources */}
                    {Object.keys(learningPlan.resources).length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Learning Resources</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {Object.entries(learningPlan.resources).flatMap(([skillId, resources]) =>
                              resources.map((resource) => (
                                <LearningResourceCard key={resource.id} resource={resource} />
                              ))
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No learning plan available for this skill.</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}