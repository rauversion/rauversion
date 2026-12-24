Rack::Attack.blocklist("admin/ip_blocks") do |request|
  # Only trust forwarded addresses from a proxy. Rails checks conflicting headers.
  peer = request.get_header("REMOTE_ADDR")
  Current.ip_address = if peer && request.trusted_proxy?(peer)
    request.get_header("action_dispatch.remote_ip").to_s
  else
    request.ip
  end

  IpBlock.blocked?(Current.ip_address)
rescue ActionDispatch::RemoteIp::IpSpoofAttackError
  true
end

Rack::Attack.blocklisted_responder = lambda do |_request|
  [403, { "content-type" => "text/plain", "cache-control" => "no-store" }, ["Forbidden\n"]]
end
