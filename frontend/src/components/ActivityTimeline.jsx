import React, { useState } from 'react';
import { toast } from 'react-toastify';
import {
    useGetAllActivitiesQuery,
    useGetActivitiesQuery,
    useCreateActivityMutation
} from '../features/activities/activitiesApiSlice';
import {
    MessageSquare,
    Phone,
    Users,
    Send,
    Clock,
    FileText,
    CheckCircle
} from 'lucide-react';

const ActivityTimeline = ({ leadId, fill = false }) => {
    const [type, setType] = useState('NOTE');
    const [content, setContent] = useState('');

    const id = Number(leadId);
    const all = useGetAllActivitiesQuery();
    const single = useGetActivitiesQuery(id, { skip: !all.isError });
    const [createActivity, { isLoading: isCreating }] = useCreateActivityMutation();

    const isLoading = all.isLoading || single.isLoading;
    const activities = all.isError
        ? single.currentData?.data?.activities || []
        : (all.data?.data?.activities || []).filter((activity) => activity.leadId === id);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!content.trim()) return;

        try {
            await createActivity({ leadId, type, content }).unwrap();
            setContent('');
            setType('NOTE');
        } catch (err) {
            toast.error(err.data?.message || 'Failed to add activity');
        }
    };

    const getActivityIcon = (type) => {
        switch (type) {
            case 'CALL': return <Phone size={16} className="text-blue-600" />;
            case 'MEETING': return <Users size={16} className="text-purple-600" />;
            case 'STATUS_CHANGE': return <CheckCircle size={16} className="text-green-600" />;
            default: return <FileText size={16} className="text-slate-600" />;
        }
    };

    const getActivityColor = (type) => {
        switch (type) {
            case 'CALL': return 'bg-blue-100 border-blue-200';
            case 'MEETING': return 'bg-purple-100 border-purple-200';
            case 'STATUS_CHANGE': return 'bg-green-100 border-green-200';
            default: return 'bg-slate-100 border-slate-200';
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('en-US', {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className={`flex flex-col bg-white overflow-hidden ${fill ? 'lg:h-full' : 'rounded-2xl border-2 border-slate-200 shadow-lg'}`}>
            {/* Header */}
            <div className="shrink-0 p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center gap-2">
                <h3 className="font-bold text-slate-800 flex items-center">
                    <MessageSquare className="w-4 h-4 mr-2 text-indigo-600" />
                    Activity Timeline
                </h3>
                <span className="shrink-0 text-xs font-medium px-2 py-1 bg-white border border-slate-200 rounded-full text-slate-500">
                    {activities.length} Events
                </span>
            </div>

            {/* Timeline List */}
            <div className={`p-4 sm:p-5 overflow-y-auto bg-white custom-scrollbar ${fill ? 'max-h-[420px] lg:max-h-none lg:flex-1 lg:min-h-0' : 'max-h-[420px]'}`}>
                {isLoading ? (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                        <Clock className="w-10 h-10 mx-auto mb-3 opacity-20" />
                        <p className="text-sm">No activities logged yet.</p>
                    </div>
                ) : (
                    <div className="relative space-y-5 before:absolute before:inset-y-0 before:left-5 before:-translate-x-px before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                        {activities.map((activity) => (
                            <div key={activity.id} className="relative flex items-start group">
                                {/* Icon Bubble */}
                                <div className={`relative z-10 shrink-0 flex items-center justify-center w-10 h-10 rounded-full border-2 bg-white ${getActivityColor(activity.type)} shadow-sm`}>
                                    {getActivityIcon(activity.type)}
                                </div>

                                {/* Content Card */}
                                <div className="ml-3 sm:ml-4 flex-1 min-w-0">
                                    <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-all group-hover:border-indigo-100">
                                        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 mb-1.5">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <span className="text-sm font-semibold text-slate-900">
                                                    {activity.user?.name || 'User'}
                                                </span>
                                                <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                                    {activity.type.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <time className="text-xs text-slate-400 whitespace-nowrap">
                                                {formatDate(activity.createdAt)}
                                            </time>
                                        </div>
                                        <p className="text-sm text-slate-600 whitespace-pre-wrap break-words leading-relaxed">
                                            {activity.content}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Activity Form */}
            <div className="shrink-0 p-3 sm:p-4 bg-slate-50 border-t border-slate-200">
                <form onSubmit={handleSubmit}>
                    <div className="flex gap-2 mb-2">
                        {['NOTE', 'CALL', 'MEETING'].map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setType(t)}
                                className={`flex-1 text-xs font-medium py-1.5 rounded-md border transition-colors ${type === t
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                    }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                    <div className="relative">
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder={`Add ${type.toLowerCase()} details...`}
                            className="block w-full rounded-lg border border-slate-300 bg-white shadow-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 text-sm min-h-[80px] p-3 pr-12 resize-none"
                            required
                        />
                        <button
                            type="submit"
                            aria-label="Add activity"
                            disabled={isCreating || !content.trim()}
                            className="absolute bottom-2 right-2 p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                        >
                            <Send size={14} />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ActivityTimeline;