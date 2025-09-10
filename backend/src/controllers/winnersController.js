import { pool } from '../config/postgres.js';

// Get recent winners
export const getRecentWinners = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const winnersQuery = `
      SELECT
        w.id,
        w.user_id,
        w.competition_id,
        t.prize_amount,
        t.ticket_number as winning_numbers,
        c.draw_date,
        w.created_at,
        u.first_name,
        u.last_name,
        u.avatar_url,
        c.title as competition_title,
        c.title_ar as competition_title_ar,
        c.prize_title,
        c.prize_title_ar,
        c.prize_value,
        c.prize_images
      FROM winners w
      LEFT JOIN users u ON w.user_id = u.id
      LEFT JOIN competitions c ON w.competition_id = c.id
      LEFT JOIN tickets t ON w.ticket_id = t.id
      WHERE c.draw_date IS NOT NULL
      ORDER BY c.draw_date DESC
      LIMIT $1
    `;

    const result = await pool.query(winnersQuery, [limit]);

    // Format the data
    const winners = result.rows.map(winner => ({
      id: winner.id,
      user: {
        id: winner.user_id,
        firstName: winner.first_name,
        lastName: winner.last_name,
        avatar: winner.avatar_url
      },
      competition: {
        id: winner.competition_id,
        title: winner.competition_title,
        titleAr: winner.competition_title_ar,
        prizeTitle: winner.prize_title,
        prizeTitleAr: winner.prize_title_ar,
        prizeValue: winner.prize_value,
        prizeImages: winner.prize_images || []
      },
      prizeAmount: winner.prize_amount,
      winningNumbers: winner.winning_numbers,
      announcedAt: winner.draw_date,
      createdAt: winner.created_at
    }));

    res.json({
      success: true,
      data: { winners }
    });

  } catch (error) {
    console.error('Get recent winners error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recent winners',
      error: error.message
    });
  }
};

// Get live activity feed
export const getLiveActivity = async (req, res) => {
  try {
    const { limit = 30 } = req.query;

    // For now, just get recent winners as activity
    const activityQuery = `
      SELECT
        'winner' as activity_type,
        w.id,
        w.user_id,
        c.ticket_price as amount,
        w.created_at,
        u.first_name,
        u.last_name,
        u.avatar_url,
        json_build_array(
          json_build_object(
            'competition_id', w.competition_id,
            'competition_title', c.title,
            'competition_title_ar', c.title_ar,
            'prize_amount', c.ticket_price
          )
        ) as items
      FROM winners w
      LEFT JOIN users u ON w.user_id = u.id
      LEFT JOIN competitions c ON w.competition_id = c.id
      WHERE w.created_at IS NOT NULL
      ORDER BY w.created_at DESC
      LIMIT $1
    `;

    const result = await pool.query(activityQuery, [limit]);

    // Format the activity data
    const activities = result.rows.map(activity => ({
      id: activity.id,
      type: activity.activity_type,
      user: {
        id: activity.user_id,
        firstName: activity.first_name,
        lastName: activity.last_name,
        avatar: activity.avatar_url
      },
      amount: activity.amount,
      items: activity.items,
      timestamp: activity.created_at
    }));

    res.json({
      success: true,
      data: { activities }
    });

  } catch (error) {
    console.error('Get live activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get live activity',
      error: error.message
    });
  }
};
