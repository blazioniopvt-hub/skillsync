'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@skillsync/ui';
import { skillIntelligenceApi, resumeApi, SkillIntelligenceSummary } from '@/lib/api';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [summary, setSummary] = useState<SkillIntelligenceSummary | null>(null);
  const [resumes, setResumes] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
      return;
    }

    if (user) {
      loadDashboardData();
    }
  }, [user, authLoading, router]);

  const loadDashboardData = async () => {
    setLoadingData(true);
    try {
      const [sumRes, resumeRes] = await Promise.allSettled([
        skillIntelligenceApi.getSummary(),
        resumeApi.list(),
      ]);

      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setSummary(sumRes.value.data);
      }
      if (resumeRes.status === 'fulfilled' && resumeRes.value?.data?.resumes) {
        setResumes(resumeRes.value.data.resumes);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  if (authLoading || (!user && !authLoading)) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-600 border-t-transparent"></div>
      </main>
    );
  }

  const displayName = user?.displayName || user?.username || user?.email || 'User';

  return (
    <AppShell>
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-700 via-primary-600 to-indigo-600 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-2">
          <Badge className="bg-white/20 text-white border-none backdrop-blur-xs text-xs font-semibold px-3 py-1">
            SkillSync SaaS Dashboard
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {displayName}!
          </h1>
          <p className="text-primary-100 text-sm sm:text-base leading-relaxed">
            Track your skill profile, verify project evidence, parse resumes with AI, and map your optimal career learning path.
          </p>
        </div>
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent hidden lg:block" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold shrink-0">
              🎯
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Skills</p>
              <h3 className="text-2xl font-black text-gray-900">{loadingData ? '...' : summary?.totalSkills || 0}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-bold shrink-0">
              ⚡
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Verified Skills</p>
              <h3 className="text-2xl font-black text-gray-900">{loadingData ? '...' : summary?.verifiedSkillsCount || 0}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-bold shrink-0">
              📜
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resumes Uploaded</p>
              <h3 className="text-2xl font-black text-gray-900">{loadingData ? '...' : resumes.length}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold shrink-0">
              📈
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Confidence</p>
              <h3 className="text-2xl font-black text-gray-900">{loadingData ? '...' : `${summary?.averageConfidence || 0}%`}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Navigation Buttons */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold text-gray-900">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link href="/skills" className="block">
            <Button variant="outline" className="w-full justify-center gap-2 text-xs sm:text-sm py-2.5">
              <span>➕</span> Add Skill
            </Button>
          </Link>
          <Link href="/evidence" className="block">
            <Button variant="outline" className="w-full justify-center gap-2 text-xs sm:text-sm py-2.5">
              <span>📜</span> Attach Evidence
            </Button>
          </Link>
          <Link href="/resumes/new" className="block">
            <Button variant="outline" className="w-full justify-center gap-2 text-xs sm:text-sm py-2.5">
              <span>📄</span> Upload Resume
            </Button>
          </Link>
          <Link href="/learning" className="block">
            <Button variant="outline" className="w-full justify-center gap-2 text-xs sm:text-sm py-2.5">
              <span>🗺️</span> Learning Paths
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Skill Breakdown & Recent Resumes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Top Skills Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold text-gray-900">Top Verified Skills</CardTitle>
              <Link href="/skills" className="text-xs text-primary-600 font-semibold hover:underline">
                View All →
              </Link>
            </CardHeader>
            <CardContent>
              {loadingData ? (
                <div className="py-8 text-center text-gray-400">Loading skill profiles...</div>
              ) : !summary?.topSkills || summary.topSkills.length === 0 ? (
                <div className="py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <p className="text-sm text-gray-500 font-medium mb-3">No skills added to your profile yet.</p>
                  <Link href="/skills">
                    <Button size="sm">Add Your First Skill</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {summary.topSkills.map((item, idx) => (
                    <div key={item.skill?.id || item.userSkill?.id || idx} className="flex items-center justify-between p-3.5 bg-white border border-gray-100 rounded-xl shadow-2xs hover:border-primary-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-700 font-bold text-xs flex items-center justify-center">
                          {item.skill.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 text-sm">{item.skill.name}</h4>
                          <span className="text-xs text-gray-500 capitalize">{item.userSkill.proficiencyLevel.toLowerCase()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-900">{item.intelligence.score * 100}%</span>
                          <span className="block text-[10px] text-gray-400">Confidence</span>
                        </div>
                        <Badge variant="outline" className="capitalize text-[10px]">
                          {item.userSkill.verificationStatus.toLowerCase()}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Resumes */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold text-gray-900">Recent Resumes</CardTitle>
              <Link href="/resumes/new" className="text-xs text-primary-600 font-semibold hover:underline">
                Upload New →
              </Link>
            </CardHeader>
            <CardContent>
              {loadingData ? (
                <div className="py-6 text-center text-gray-400">Loading resumes...</div>
              ) : resumes.length === 0 ? (
                <div className="py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <p className="text-sm text-gray-500 font-medium mb-3">No resumes uploaded yet.</p>
                  <Link href="/resumes/new">
                    <Button size="sm" variant="outline">Upload Resume for AI Parsing</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {resumes.slice(0, 3).map((res) => (
                    <div key={res.id} className="flex items-center justify-between p-3.5 bg-white border border-gray-100 rounded-xl shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-xs flex items-center justify-center">
                          📄
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 text-sm truncate max-w-[200px] sm:max-w-xs">{res.originalFilename}</h4>
                          <span className="text-xs text-gray-400">{new Date(res.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <Link href={`/resumes/${res.id}/analyze`}>
                        <Button size="sm" variant="ghost" className="text-xs text-primary-600">
                          View Analysis →
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Account Info & Profile Card */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-gray-900">Account Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                <div className="w-10 h-10 rounded-full bg-primary-600 text-white font-bold flex items-center justify-center">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{displayName}</h4>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-gray-50">
                  <dt className="text-gray-500 font-medium">Role</dt>
                  <dd className="font-semibold text-gray-900 uppercase">{user?.role || 'USER'}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-50">
                  <dt className="text-gray-500 font-medium">Account Status</dt>
                  <dd className="font-semibold text-emerald-600 uppercase">{user?.status}</dd>
                </div>
              </dl>

              <div className="pt-2 space-y-2">
                <Link href="/profile" className="block">
                  <Button variant="outline" size="sm" className="w-full justify-center">
                    Edit Profile Details
                  </Button>
                </Link>
                <Link href="/settings" className="block">
                  <Button variant="ghost" size="sm" className="w-full justify-center text-gray-600">
                    Account Settings
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}