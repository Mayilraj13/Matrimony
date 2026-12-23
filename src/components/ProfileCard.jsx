import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ProfileCard({ profile, children }) {
  if (!profile) return null;

  return (
    <article className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
      {profile.photo_url ? (
        <img src={profile.photo_url} alt={`${profile.display_name}'s profile`} className="h-52 w-full object-cover" />
      ) : (
        <div className="flex h-40 items-center justify-center bg-[#FAF6F0] text-brand-700">
          <Heart aria-hidden="true" className="h-10 w-10" />
        </div>
      )}
      <div className="p-5">
        <Link to={`/profiles/${profile.id}`} className="text-lg font-bold text-brand-900 hover:underline">
          {profile.display_name}
        </Link>
        <p className="mt-2 text-sm text-gray-700">
          {[profile.age && `${profile.age} years`, profile.height_cm && `${profile.height_cm} cm`, profile.gender]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="mt-1 text-sm text-gray-700">
          {[profile.education, profile.occupation, profile.work_location].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1 text-sm text-gray-700">
          {[profile.religion, profile.community, profile.rasi, profile.star].filter(Boolean).join(' · ')}
        </p>
        {profile.public_intro && <p className="mt-3 line-clamp-3 text-sm text-gray-700">{profile.public_intro}</p>}
        {children && <div className="mt-5 flex flex-wrap gap-2">{children}</div>}
      </div>
    </article>
  );
}
