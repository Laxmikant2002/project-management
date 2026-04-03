$base='http://localhost:8000/api'

function To-JsonString($obj) {
  return ($obj | ConvertTo-Json -Depth 10 -Compress)
}

function Find-ById($arr, $id) {
  return [bool]($arr | Where-Object { $_._id -eq $id })
}

$results = @()
function Add-Result($name, $ok, $status, $details) {
  $script:results += [pscustomobject]@{
    name = $name
    ok = $ok
    status = $status
    details = $details
  }
}

function Api-Request {
  param(
    [string]$Method,
    [string]$Url,
    [hashtable]$Headers = $null,
    [object]$Body = $null
  )

  try {
    $params = @{
      Uri = $Url
      Method = $Method
      ErrorAction = 'Stop'
      UseBasicParsing = $true
    }

    if ($Headers) { $params.Headers = $Headers }
    if ($Body) {
      $params.ContentType = 'application/json'
      $params.Body = ($Body | ConvertTo-Json -Depth 10)
    }

    $resp = Invoke-WebRequest @params
    $json = $null
    try { $json = $resp.Content | ConvertFrom-Json } catch {}

    return [pscustomobject]@{
      ok = $true
      status = [int]$resp.StatusCode
      json = $json
      raw = $resp.Content
      error = $null
    }
  } catch {
    $status = $null
    $body = $null
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
      try {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $body = $reader.ReadToEnd()
        $reader.Close()
      } catch {}
    }

    $json = $null
    try { $json = $body | ConvertFrom-Json } catch {}

    return [pscustomobject]@{
      ok = $false
      status = $status
      json = $json
      raw = $body
      error = $_.Exception.Message
    }
  }
}

function New-TestUser {
  param([string]$Prefix)

  $email = "$Prefix.$([guid]::NewGuid().ToString('N').Substring(0,8))@example.com"
  $password = 'pass1234'

  $reg = Api-Request -Method POST -Url "$base/auth/register" -Body @{
    name = $Prefix
    email = $email
    password = $password
  }

  $login = Api-Request -Method POST -Url "$base/auth/login" -Body @{
    email = $email
    password = $password
  }

  return [pscustomobject]@{
    email = $email
    password = $password
    reg = $reg
    login = $login
    token = $login.json.access_token
    userId = $login.json.user._id
    workspaceId = $login.json.user.currentWorkspace
  }
}

$owner = New-TestUser -Prefix 'StoreOwner'
Add-Result 'POST /auth/register owner' ($owner.reg.status -eq 201) $owner.reg.status $owner.reg.raw
Add-Result 'POST /auth/login owner' ($owner.login.status -eq 200 -and [bool]$owner.token) $owner.login.status ("token=" + [bool]$owner.token)

$member = New-TestUser -Prefix 'StoreMember'
Add-Result 'POST /auth/register member' ($member.reg.status -eq 201) $member.reg.status $member.reg.raw
Add-Result 'POST /auth/login member' ($member.login.status -eq 200 -and [bool]$member.token) $member.login.status ("token=" + [bool]$member.token)

$ownerHeaders = @{ Authorization = "Bearer $($owner.token)" }
$memberHeaders = @{ Authorization = "Bearer $($member.token)" }

$unauth = Api-Request -Method GET -Url "$base/user/current"
Add-Result 'GET /user/current without token' ($unauth.status -eq 401) $unauth.status $unauth.error

$current = Api-Request -Method GET -Url "$base/user/current" -Headers $ownerHeaders
Add-Result 'GET /user/current with token' ($current.status -eq 200 -and $current.json.user._id -eq $owner.userId) $current.status (To-JsonString $current.json)

$wsAll = Api-Request -Method GET -Url "$base/workspace/all" -Headers $ownerHeaders
$ownerWorkspacePresent = Find-ById $wsAll.json.workspaces $owner.workspaceId
Add-Result 'Storage: owner workspace exists' ($wsAll.status -eq 200 -and $ownerWorkspacePresent) $wsAll.status ("ownerWorkspacePresent=" + $ownerWorkspacePresent)

$wsDetail = Api-Request -Method GET -Url "$base/workspace/$($owner.workspaceId)" -Headers $ownerHeaders
$inviteCode = $wsDetail.json.workspace.inviteCode
Add-Result 'GET /workspace/:id has inviteCode' ($wsDetail.status -eq 200 -and [bool]$inviteCode) $wsDetail.status ("inviteCode=" + $inviteCode)

$join = Api-Request -Method POST -Url "$base/member/workspace/$inviteCode/join" -Headers $memberHeaders
Add-Result 'POST /member/workspace/:inviteCode/join' ($join.status -eq 200) $join.status (To-JsonString $join.json)

$members = Api-Request -Method GET -Url "$base/workspace/members/$($owner.workspaceId)" -Headers $ownerHeaders
$memberFound = [bool]($members.json.members | Where-Object { $_.userId._id -eq $member.userId })
Add-Result 'Storage: joined member persisted' ($members.status -eq 200 -and $memberFound) $members.status ("memberFound=" + $memberFound)

$createWs = Api-Request -Method POST -Url "$base/workspace/create/new" -Headers $ownerHeaders -Body @{
  name = 'Storage Workspace'
  description = 'storage test'
}
$newWorkspaceId = $createWs.json.workspace._id
Add-Result 'POST /workspace/create/new' ($createWs.status -eq 201 -and [bool]$newWorkspaceId) $createWs.status ("newWorkspaceId=" + $newWorkspaceId)

$wsAfterCreate = Api-Request -Method GET -Url "$base/workspace/all" -Headers $ownerHeaders
$newWorkspacePresent = Find-ById $wsAfterCreate.json.workspaces $newWorkspaceId
Add-Result 'Storage: new workspace listed' ($wsAfterCreate.status -eq 200 -and $newWorkspacePresent) $wsAfterCreate.status ("newWorkspacePresent=" + $newWorkspacePresent)

$updateWs = Api-Request -Method PUT -Url "$base/workspace/update/$newWorkspaceId" -Headers $ownerHeaders -Body @{
  name = 'Storage Workspace Updated'
  description = 'updated'
}
$workspaceNameUpdated = ($updateWs.json.workspace.name -eq 'Storage Workspace Updated')
Add-Result 'PUT /workspace/update/:id' ($updateWs.status -eq 200 -and $workspaceNameUpdated) $updateWs.status ("workspaceNameUpdated=" + $workspaceNameUpdated)

$appointmentStart = (Get-Date).ToUniversalTime().AddHours(1).ToString('o')
$appointmentEnd = (Get-Date).ToUniversalTime().AddHours(2).ToString('o')

$createAppointment = Api-Request -Method POST -Url "$base/appointment/workspace/$($owner.workspaceId)/create" -Headers $ownerHeaders -Body @{
  title = 'Storage Appointment'
  description = 'persist appointment'
  location = 'Main Office'
  startAt = $appointmentStart
  endAt = $appointmentEnd
  status = 'SCHEDULED'
}
$appointmentId = $createAppointment.json.appointment._id
Add-Result 'POST /appointment/workspace/:id/create' ($createAppointment.status -eq 201 -and [bool]$appointmentId) $createAppointment.status ("appointmentId=" + $appointmentId)

$duplicateAppointment = Api-Request -Method POST -Url "$base/appointment/workspace/$($owner.workspaceId)/create" -Headers $ownerHeaders -Body @{
  title = 'Storage Appointment'
  description = 'duplicate appointment'
  location = 'Main Office'
  startAt = $appointmentStart
  endAt = $appointmentEnd
  status = 'SCHEDULED'
}
Add-Result 'POST /appointment/workspace/:id/create duplicate blocked' ($duplicateAppointment.status -eq 400) $duplicateAppointment.status (To-JsonString $duplicateAppointment.json)

$appointmentList = Api-Request -Method GET -Url "$base/appointment/workspace/$($owner.workspaceId)/all" -Headers $ownerHeaders
$appointmentInList = Find-ById $appointmentList.json.appointments $appointmentId
Add-Result 'Storage: appointment listed' ($appointmentList.status -eq 200 -and $appointmentInList) $appointmentList.status ("appointmentInList=" + $appointmentInList)

$appointmentGet = Api-Request -Method GET -Url "$base/appointment/$appointmentId/workspace/$($owner.workspaceId)" -Headers $ownerHeaders
Add-Result 'GET /appointment/:id/workspace/:id' ($appointmentGet.status -eq 200 -and $appointmentGet.json.appointment._id -eq $appointmentId) $appointmentGet.status (To-JsonString $appointmentGet.json)

$appointmentUpdate = Api-Request -Method PUT -Url "$base/appointment/$appointmentId/workspace/$($owner.workspaceId)/update" -Headers $ownerHeaders -Body @{
  status = 'COMPLETED'
  location = 'Conference Room'
}
$appointmentUpdated = ($appointmentUpdate.json.appointment.status -eq 'COMPLETED' -and $appointmentUpdate.json.appointment.location -eq 'Conference Room')
Add-Result 'PUT /appointment/:id/workspace/:id/update' ($appointmentUpdate.status -eq 200 -and $appointmentUpdated) $appointmentUpdate.status ("appointmentUpdated=" + $appointmentUpdated)

$appointmentDelete = Api-Request -Method DELETE -Url "$base/appointment/$appointmentId/workspace/$($owner.workspaceId)/delete" -Headers $ownerHeaders
Add-Result 'DELETE /appointment/:id/workspace/:id/delete' ($appointmentDelete.status -eq 200) $appointmentDelete.status (To-JsonString $appointmentDelete.json)

$appointmentAfterDelete = Api-Request -Method GET -Url "$base/appointment/workspace/$($owner.workspaceId)/all" -Headers $ownerHeaders
$appointmentStillPresent = Find-ById $appointmentAfterDelete.json.appointments $appointmentId
Add-Result 'Storage: appointment removed after delete' ($appointmentAfterDelete.status -eq 200 -and -not $appointmentStillPresent) $appointmentAfterDelete.status ("appointmentStillPresent=" + $appointmentStillPresent)

$createProject = Api-Request -Method POST -Url "$base/project/workspace/$($owner.workspaceId)/create" -Headers $ownerHeaders -Body @{
  name = 'Storage Project'
  description = 'persist me'
  emoji = 'SP'
}
$projectId = $createProject.json.project._id
Add-Result 'POST /project/workspace/:id/create' ($createProject.status -eq 200 -and [bool]$projectId) $createProject.status ("projectId=" + $projectId)

$projectList = Api-Request -Method GET -Url "$base/project/workspace/$($owner.workspaceId)/all" -Headers $ownerHeaders
$projectInList = Find-ById $projectList.json.projects $projectId
Add-Result 'Storage: project listed' ($projectList.status -eq 200 -and $projectInList) $projectList.status ("projectInList=" + $projectInList)

$projectGet = Api-Request -Method GET -Url "$base/project/$projectId/workspace/$($owner.workspaceId)" -Headers $ownerHeaders
Add-Result 'GET /project/:id/workspace/:id' ($projectGet.status -eq 200 -and $projectGet.json.project._id -eq $projectId) $projectGet.status (To-JsonString $projectGet.json)

$projectUpdate = Api-Request -Method PUT -Url "$base/project/$projectId/workspace/$($owner.workspaceId)/update" -Headers $ownerHeaders -Body @{
  name = 'Storage Project Updated'
  description = 'changed'
  emoji = 'SU'
}
$projectUpdated = ($projectUpdate.json.project.name -eq 'Storage Project Updated')
Add-Result 'PUT /project/:id/workspace/:id/update' ($projectUpdate.status -eq 200 -and $projectUpdated) $projectUpdate.status ("projectUpdated=" + $projectUpdated)

$createTask = Api-Request -Method POST -Url "$base/task/projects/$projectId/workspace/$($owner.workspaceId)/create" -Headers $ownerHeaders -Body @{
  title = 'Storage Task'
  description = 'persist task'
  priority = 'MEDIUM'
  status = 'TODO'
}
$taskId = $createTask.json.task._id
Add-Result 'POST /task/projects/:projectId/workspace/:id/create' ($createTask.status -eq 200 -and [bool]$taskId) $createTask.status ("taskId=" + $taskId)

$taskList = Api-Request -Method GET -Url "$base/task/workspace/$($owner.workspaceId)/all?projectId=$projectId" -Headers $ownerHeaders
$taskInList = Find-ById $taskList.json.tasks $taskId
Add-Result 'Storage: task listed' ($taskList.status -eq 200 -and $taskInList) $taskList.status ("taskInList=" + $taskInList)

$taskGet = Api-Request -Method GET -Url "$base/task/$taskId/project/$projectId/workspace/$($owner.workspaceId)" -Headers $ownerHeaders
Add-Result 'GET /task/:id/project/:projectId/workspace/:id' ($taskGet.status -eq 200 -and $taskGet.json.task._id -eq $taskId) $taskGet.status (To-JsonString $taskGet.json)

$taskUpdate = Api-Request -Method PUT -Url "$base/task/$taskId/projects/$projectId/workspace/$($owner.workspaceId)/update" -Headers $ownerHeaders -Body @{
  title = 'Storage Task Updated'
  description = 'changed'
  priority = 'HIGH'
  status = 'IN_PROGRESS'
}
$taskUpdated = ($taskUpdate.json.task.status -eq 'IN_PROGRESS' -and $taskUpdate.json.task.priority -eq 'HIGH')
Add-Result 'PUT /task/:id/projects/:projectId/workspace/:id/update' ($taskUpdate.status -eq 200 -and $taskUpdated) $taskUpdate.status ("taskUpdated=" + $taskUpdated)

$taskDelete = Api-Request -Method DELETE -Url "$base/task/$taskId/workspace/$($owner.workspaceId)/delete" -Headers $ownerHeaders
Add-Result 'DELETE /task/:id/workspace/:id/delete' ($taskDelete.status -eq 200) $taskDelete.status (To-JsonString $taskDelete.json)

$taskAfterDelete = Api-Request -Method GET -Url "$base/task/workspace/$($owner.workspaceId)/all?projectId=$projectId" -Headers $ownerHeaders
$taskStillPresent = Find-ById $taskAfterDelete.json.tasks $taskId
Add-Result 'Storage: task removed after delete' ($taskAfterDelete.status -eq 200 -and -not $taskStillPresent) $taskAfterDelete.status ("taskStillPresent=" + $taskStillPresent)

$projectDelete = Api-Request -Method DELETE -Url "$base/project/$projectId/workspace/$($owner.workspaceId)/delete" -Headers $ownerHeaders
Add-Result 'DELETE /project/:id/workspace/:id/delete' ($projectDelete.status -eq 200) $projectDelete.status (To-JsonString $projectDelete.json)

$projectAfterDelete = Api-Request -Method GET -Url "$base/project/workspace/$($owner.workspaceId)/all" -Headers $ownerHeaders
$projectStillPresent = Find-ById $projectAfterDelete.json.projects $projectId
Add-Result 'Storage: project removed after delete' ($projectAfterDelete.status -eq 200 -and -not $projectStillPresent) $projectAfterDelete.status ("projectStillPresent=" + $projectStillPresent)

$workspaceDelete = Api-Request -Method DELETE -Url "$base/workspace/delete/$newWorkspaceId" -Headers $ownerHeaders
Add-Result 'DELETE /workspace/delete/:id' ($workspaceDelete.status -eq 200) $workspaceDelete.status (To-JsonString $workspaceDelete.json)

$workspaceAfterDelete = Api-Request -Method GET -Url "$base/workspace/all" -Headers $ownerHeaders
$workspaceStillPresent = Find-ById $workspaceAfterDelete.json.workspaces $newWorkspaceId
Add-Result 'Storage: workspace removed after delete' ($workspaceAfterDelete.status -eq 200 -and -not $workspaceStillPresent) $workspaceAfterDelete.status ("workspaceStillPresent=" + $workspaceStillPresent)

$logout = Api-Request -Method POST -Url "$base/auth/logout" -Headers $ownerHeaders
Add-Result 'POST /auth/logout' ($logout.status -eq 200) $logout.status (To-JsonString $logout.json)

$summary = [pscustomobject]@{
  total = $results.Count
  passed = ($results | Where-Object { $_.ok }).Count
  failed = ($results | Where-Object { -not $_.ok }).Count
}

[pscustomobject]@{
  summary = $summary
  failures = ($results | Where-Object { -not $_.ok })
  results = $results
} | ConvertTo-Json -Depth 8
