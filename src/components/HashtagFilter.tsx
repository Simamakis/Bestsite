import React from 'react';

interface HashtagFilterProps {
  hashtags: string[];
  selectedHashtags: string[];
  onHashtagSelect: (hashtags: string[]) => void;
}

const HashtagFilter: React.FC<HashtagFilterProps> = ({
  hashtags,
  selectedHashtags,
  onHashtagSelect,
}) => {
  const toggleHashtag = (hashtag: string) => {
    if (selectedHashtags.includes(hashtag)) {
      onHashtagSelect(selectedHashtags.filter(tag => tag !== hashtag));
    } else {
      onHashtagSelect([...selectedHashtags, hashtag]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {hashtags.map(hashtag => (
        <button
          key={hashtag}
          onClick={() => toggleHashtag(hashtag)}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors
            ${
              selectedHashtags.includes(hashtag)
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
        >
          {hashtag}
        </button>
      ))}
    </div>
  );
};

export default HashtagFilter; 