
import React, { useState, useRef } from 'react';
import { StoredProfile } from '../../types';
import { useProfileManager } from '../../hooks/useProfileManager';
import Modal from './Modal';
import { Button, Input, FormField, Textarea } from '../forms/FormComponents';

type ProfileManager = Pick<ReturnType<typeof useProfileManager>, 'switchProfile' | 'createNewProfile' | 'deleteProfile' | 'loadProfileFromFile'>;

interface ProfileManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    profiles: StoredProfile[];
    activeProfileId: string;
    manager: ProfileManager;
}

const ProfileManagerModal: React.FC<ProfileManagerModalProps> = ({ isOpen, onClose, profiles, activeProfileId, manager }) => {
    const [newProfileName, setNewProfileName] = useState('');
    const [pastedJson, setPastedJson] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleCreate = () => {
        if (newProfileName.trim()) {
            manager.createNewProfile(newProfileName.trim());
            setNewProfileName('');
        }
    };

    const handleDelete = (id: string, name: string) => {
        if (window.confirm(`Are you sure you want to delete the profile "${name}"? This action cannot be undone.`)) {
            manager.deleteProfile(id);
        }
    };

    const handleDownload = (profileToDownload: StoredProfile) => {
        // The content of the file is the FinancialProfile object, pretty-printed.
        const content = JSON.stringify(profileToDownload.profile, null, 2);
        const blob = new Blob([content], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        // Create a user-friendly filename.
        link.download = `${profileToDownload.name.replace(/\s/g, '_')}.json`;
        
        document.body.appendChild(link);
        link.click();
        
        // Clean up the temporary URL and link.
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const text = event.target?.result as string;
            const result = await manager.loadProfileFromFile(text, file.name);
            if (result.success) {
                onClose();
            } else {
                alert(`Error loading file: ${result.error || 'Unknown error'}`);
            }
        };
        reader.readAsText(file);
        if(fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleLoadFromText = async () => {
        if (!pastedJson.trim()) return;
        const result = await manager.loadProfileFromFile(pastedJson.trim(), 'Pasted Profile');
        if (result.success) {
            onClose();
        } else {
            alert(`Error loading profile from text: ${result.error || 'Unknown error'}`);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Manage Profiles">
            <div className="flex flex-col md:flex-row gap-4 min-h-[40vh]">
                <aside className="w-full md:w-1/3 border-r border-terminal-gray pr-4 space-y-4">
                    <div>
                        <h3 className="font-semibold text-terminal-light-gray mb-2 pb-1 border-b border-terminal-gray">CREATE NEW PROFILE</h3>
                        <FormField label="NEW_PROFILE_NAME">
                            <Input 
                                value={newProfileName}
                                onChange={(e) => setNewProfileName(e.target.value)}
                                placeholder="e.g., Aggressive Growth"
                            />
                        </FormField>
                        <Button onClick={handleCreate} disabled={!newProfileName.trim()} className="mt-2 w-full">CREATE</Button>
                    </div>
                     <div>
                        <h3 className="font-semibold text-terminal-light-gray mb-2 pb-1 border-b border-terminal-gray">LOAD FROM FILE</h3>
                        <input type="file" accept=".json" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                        <Button onClick={() => fileInputRef.current?.click()} className="w-full" variant="secondary">
                            LOAD .JSON FILE
                        </Button>
                    </div>
                    <div>
                        <h3 className="font-semibold text-terminal-light-gray mb-2 pb-1 border-b border-terminal-gray">LOAD FROM TEXT</h3>
                        <FormField label="PASTE_JSON_CONTENT">
                            <Textarea
                                rows={5}
                                value={pastedJson}
                                onChange={(e) => setPastedJson(e.target.value)}
                                placeholder="Paste the contents of your JSON file here..."
                            />
                        </FormField>
                        <Button onClick={handleLoadFromText} disabled={!pastedJson.trim()} className="mt-2 w-full">
                            LOAD FROM TEXT
                        </Button>
                    </div>
                </aside>

                <main className="w-full md:w-2/3">
                    <h3 className="font-semibold text-terminal-light-gray mb-2 pb-1 border-b border-terminal-gray">EXISTING PROFILES</h3>
                    <div className="space-y-2">
                        {profiles.map(p => (
                            <div key={p.id} className="p-2 border border-terminal-gray flex justify-between items-center">
                                <div>
                                    <p className="font-bold text-terminal-cyan">{p.name}</p>
                                    {p.id === activeProfileId && <span className="text-xs text-terminal-green font-bold">[ACTIVE]</span>}
                                </div>
                                <div className="flex gap-2">
                                    <Button onClick={() => manager.switchProfile(p.id)} disabled={p.id === activeProfileId} variant="secondary">
                                        SWITCH TO
                                    </Button>
                                    <Button onClick={() => handleDownload(p)} variant="secondary">
                                        DOWNLOAD
                                    </Button>
                                    <Button onClick={() => handleDelete(p.id, p.name)} variant="danger" disabled={profiles.length <= 1}>
                                        DELETE
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </main>
            </div>
        </Modal>
    );
};

export default ProfileManagerModal;
