<?php

namespace App\Http\Controllers\Notification;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use App\Models\Notification;

class NotificationsController extends Controller
{

    public function getNotificationsCall(): JsonResponse {
        return $this->getNotifications();
    }

    public function getNotifications(): JsonResponse {
        $userId = Auth::user()->id;
        $notify = Notification::where('user_id', $userId)->where('clean_all', 0)->get();

        return response()->json($notify);
    }

    public function clearNotification(Request $request): JsonResponse {
        $id = $request->input('id');
        $userId = Auth::user()->id;
        // Cambiar todas las notificaciones no leídas (read=0) a leídas (read=1) para el usuario autenticado
        $notify = Notification::where('user_id', $userId)->where('id', $id)->update(['clean_all' => 1]);

        $notifications = $this->getNotificationsCall();
        if($notify) {
            return response()->json(['success' => true, $notifications]);
        }
        return response()->json(['success' => false, $notifications]);
    }

    public function clearNotificationAll(): JsonResponse {
        $userId = Auth::user()->id;
        // Cambiar todas las notificaciones no leídas (read=0) a leídas (read=1) para el usuario autenticado
        $notify = Notification::where('user_id', $userId)->where('clean_all', 0)->update(['clean_all' => 1]);

        $notifications = $this->getNotificationsCall();
        if($notify) {
            return response()->json(['success' => true, $notifications]);
        }
        return response()->json(['success' => false, $notifications]);
    }

    public function readNotificationAll(): JsonResponse {
        $userId = Auth::user()->id;
        // Cambiar todas las notificaciones no leídas (read=0) a leídas (read=1) para el usuario autenticado
        $notify = Notification::where('user_id', $userId)->where('read', 0)->update(['read' => 1]);

        $notifications = $this->getNotificationsCall();
        if($notify) {
            return response()->json(['success' => true, $notifications]);
        }
        return response()->json(['success' => false, $notifications]);
    }

    public function readNotification(Request $request): JsonResponse {
        $idNotify = $request->input('id');
        if ($idNotify == 0) return response()->json(['success' => false]);
        $notify = Notification::find($idNotify);
        $notify->read = 1;
        $notify->save();
        $notifications = $this->getNotificationsCall();
        if($notify) {
            return response()->json(['success' => true, $notifications]);
        }
        return response()->json(['success' => false]);
    }

    public function createNotification($request): Array
    {
        $notification = new Notification();
        $notification->user_id = $request['user_id'];
        $notification->type = $request['type'];
        $notification->title = $request['title'];
        $notification->description = $request['description'] ?? null;
        $notification->image_url = $request['image_url'] ?? null;
        $notification->action_url = $request['action_url'] ?? null;
        $notification->time_label = now()->diffForHumans();
        $notification->read = false;
        $notification->clean_all = 0;
        $notification->created_at = now();
        $notification->updated_at = now();
        $notification->save();

        $notifications = $this->getNotificationsCall();

        return [
            'success' => true,
            'notification' => $notification,
            'notifications' => $notifications,
        ];
    }

}
