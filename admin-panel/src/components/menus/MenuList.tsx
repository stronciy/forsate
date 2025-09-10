'use client';

import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  Bars3Icon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

interface Menu {
  id: string;
  name: string;
  name_ar?: string;
  location?: string;
  location_display_name?: string;
  location_display_name_ar?: string;
  is_active: boolean;
  items_count: number;
  created_at: string;
  updated_at: string;
}

interface MenuLocation {
  id: string;
  name: string;
  display_name: string;
  display_name_ar?: string;
  description?: string;
}

export default function MenuList() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [locations, setLocations] = useState<MenuLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    loadMenus();
    loadLocations();
  }, []);

  const loadMenus = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getMenus();
      
      if (response.ok) {
        const data = await response.json();
        setMenus(data.data);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to load menus');
      }
    } catch (err) {
      console.error('Error loading menus:', err);
      setError('Network error while loading menus');
    } finally {
      setLoading(false);
    }
  };

  const loadLocations = async () => {
    try {
      const response = await adminApi.getMenuLocations();
      
      if (response.ok) {
        const data = await response.json();
        setLocations(data.data);
      }
    } catch (err) {
      console.error('Error loading menu locations:', err);
    }
  };

  const handleDeleteMenu = async (menuId: string, menuName: string) => {
    if (!window.confirm(`Are you sure you want to delete the menu "${menuName}"? This will also delete all menu items.`)) {
      return;
    }

    try {
      const response = await adminApi.deleteMenu(menuId);
      
      if (response.ok) {
        setMenus(menus.filter(menu => menu.id !== menuId));
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to delete menu');
      }
    } catch (err) {
      console.error('Error deleting menu:', err);
      setError('Network error while deleting menu');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Menu Management</h1>
          <p className="text-gray-600">Manage your website navigation menus</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Create Menu</span>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Menu Locations Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">Available Menu Locations</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {locations.map(location => (
            <div key={location.id} className="text-sm">
              <div className="font-medium text-blue-800">{location.display_name}</div>
              <div className="text-blue-600">{location.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Menus List */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Existing Menus</h2>
        </div>

        {menus.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <Bars3Icon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No menus found</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first menu.</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
            >
              Create Menu
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {menus.map(menu => (
              <div key={menu.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h3 className="text-lg font-medium text-gray-900">{menu.name}</h3>
                    {menu.name_ar && (
                      <span className="text-sm text-gray-500">({menu.name_ar})</span>
                    )}
                    {menu.is_active ? (
                      <EyeIcon className="w-5 h-5 text-green-500" title="Active" />
                    ) : (
                      <EyeSlashIcon className="w-5 h-5 text-gray-400" title="Inactive" />
                    )}
                  </div>
                  <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                    <span>
                      Location: {menu.location_display_name || 'Not assigned'}
                    </span>
                    <span>
                      Items: {menu.items_count}
                    </span>
                    <span>
                      Updated: {new Date(menu.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Link
                    href={`/menus/${menu.id}`}
                    className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50"
                    title="Edit Menu"
                  >
                    <PencilIcon className="w-5 h-5" />
                  </Link>
                  <button
                    onClick={() => handleDeleteMenu(menu.id, menu.name)}
                    className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50"
                    title="Delete Menu"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Menu Modal would go here */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-4">Create New Menu</h3>
            {/* Form content will be added in next component */}
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
