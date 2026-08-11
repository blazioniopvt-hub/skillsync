import Link from 'next/link';
import { Button } from '@skillsync/ui';

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-2xl">
        <div className="mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">SkillSync</h1>
          <p className="text-xl text-gray-600 mb-4">
            Intelligent platform for skills discovery and career development
          </p>
          <p className="text-gray-500">Phase 3: Authentication & Identity</p>
        </div>

        <div className="space-y-4">
          <Link href="/auth/login">
            <Button size="lg" className="w-full sm:w-auto">
              Sign in
            </Button>
          </Link>
          <Link href="/auth/register">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              Create account
            </Button>
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Showcase Skills</h3>
            <p className="text-gray-600">Build a comprehensive skill profile with proficiency levels and evidence.</p>
          </div>
          <div className="p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Project Portfolio</h3>
            <p className="text-gray-600">Create and share projects linked to your skills.</p>
          </div>
          <div className="p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Discover Opportunities</h3>
            <p className="text-gray-600">Find jobs, internships, and projects matching your skills.</p>
          </div>
        </div>
      </div>
    </main>
  );
}