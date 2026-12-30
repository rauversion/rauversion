class InsightsController < ApplicationController
  before_action :authenticate_user!

  def show
    return render_blank if request.format.html?

    username = request.path_parameters[:user_id]
    @user = username ? User.find_by!(username: username) : current_user
    @period = params[:period].presence_in(%w[30d 6m 12m]) || "12m"
    now = Time.current
    start = case @period
    when "30d" then 29.days.ago(now).beginning_of_day
    when "6m" then 5.months.ago(now).beginning_of_month
    else 11.months.ago(now).beginning_of_month
    end
    range = start..now
    @events = ListeningEvent.where(resource_profile_id: @user.id, created_at: range)
    @countries = @events.where.not(country: [nil, ""])
    interval = @period == "30d" ? :day : :month
    @series = @events.group_by_period(interval, :created_at, range: range).count
  end
end
